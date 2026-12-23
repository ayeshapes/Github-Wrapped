/**
 * Minimal wrapper around the GitHub GraphQL v4 API (`/graphql`) for
 * fetching public data only — no user OAuth flow anywhere in this module.
 *
 * ⚠️ Important nuance: unlike GitHub's REST API, the GraphQL API does not
 * serve fully anonymous requests — every request needs *some* bearer
 * token, or GitHub returns 401. That's a GitHub platform requirement, not
 * a design choice here. "Unauthenticated" in this ticket means: no per-user
 * OAuth handshake, no user-scoped access token, nothing tied to a signed-in
 * account. We use a single server-side token (`GITHUB_SERVER_TOKEN`, a
 * fine-grained PAT with **no scopes/read-only public access**) purely to
 * satisfy that transport requirement, and self-limit our own call volume
 * to stay under the 60 requests/hour envelope GitHub grants anonymous
 * REST callers — so we behave like an unauthenticated client even though
 * one header is required to get through the door.
 *
 * A missing server token is a configuration error. Do not send a
 * request that GitHub cannot authenticate or spend local rate budget.
 */

import { cache } from '@/lib/cache';

const GITHUB_GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

/** Stay comfortably under GitHub's 60/hr unauthenticated-tier ceiling. */
const RATE_LIMIT_MAX_REQUESTS = 55;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_SECONDS = RATE_LIMIT_WINDOW_MS / 1000;

export class GitHubGraphQLError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly errors?: unknown,
  ) {
    super(message);
    this.name = 'GitHubGraphQLError';
  }
}

export class GitHubAuthenticationError extends GitHubGraphQLError {
  constructor(public readonly reason: 'missing' | 'rejected') {
    super(reason === 'missing' ? 'GITHUB_SERVER_TOKEN is not configured.' : 'GitHub rejected GITHUB_SERVER_TOKEN.',
      reason === 'rejected' ? 401 : undefined);
    this.name = 'GitHubAuthenticationError';
  }
}

/**
 * Thrown when a GraphQL query's `user` field comes back null — i.e. the
 * requested GitHub username doesn't exist (or is a different account
 * type GraphQL won't resolve as a `User`). Previously every query threw
 * a plain `Error` with a "not found" substring and callers (like
 * app/api/wrapped/route.ts) matched on that string to pick a 404 —
 * fragile, since any unrelated error containing "not found" would be
 * misclassified. This gives callers an `instanceof` check instead.
 */
export class UserNotFoundError extends Error {
  constructor(public readonly username: string) {
    super(`GitHub user "${username}" not found.`);
    this.name = 'UserNotFoundError';
  }
}

export class RateLimitExceededError extends Error {
  constructor(public readonly retryAfterMs: number) {
    super(
      `Local rate limit reached (${RATE_LIMIT_MAX_REQUESTS} req/${RATE_LIMIT_WINDOW_MS / 60_000}min). ` +
        `Retry in ${Math.ceil(retryAfterMs / 1000)}s.`,
    );
    this.name = 'RateLimitExceededError';
  }
}

/**
 * In-memory sliding-window request log. This is the fallback path only
 * now — used when the shared Redis-backed counter below can't be
 * reached (no credentials configured, e.g. local dev/tests; or a real
 * Redis outage). Kept because it still protects a *single* process even
 * when Redis is unavailable, which is strictly better than not
 * rate-limiting at all during an outage.
 */
const requestTimestamps: number[] = [];

function assertWithinInMemoryRateLimit(): void {
  const now = Date.now();

  while (requestTimestamps.length > 0 && now - requestTimestamps[0] > RATE_LIMIT_WINDOW_MS) {
    requestTimestamps.shift();
  }

  if (requestTimestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = requestTimestamps[0];
    const retryAfterMs = RATE_LIMIT_WINDOW_MS - (now - oldest);
    throw new RateLimitExceededError(retryAfterMs);
  }

  requestTimestamps.push(now);
}

/**
 * Fixed-window key for the current hour, e.g. `github-gql:rate:473821`
 * (the window index, not a timestamp) — every instance hitting the same
 * window index shares the same Redis key, which is what makes this
 * budget shared across multiple serverless instances instead of
 * per-process like the in-memory fallback above.
 */
function currentRateLimitWindowKey(): string {
  const windowIndex = Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS);
  return `github-gql:rate:${windowIndex}`;
}

/**
 * Enforces the shared 55/hr budget via Redis (`INCR`, atomic across
 * instances) when reachable, and transparently falls back to the
 * process-local sliding window when it isn't — e.g. no
 * UPSTASH_REDIS_REST_URL/TOKEN configured (local dev, most unit tests),
 * or Redis is genuinely down. A Redis outage degrades the *scope* of
 * the limit (shared → per-process) rather than removing it, and never
 * blocks a GitHub call outright just because Redis is unreachable.
 */
async function assertWithinRateLimit(): Promise<void> {
  try {
    const count = await cache.incrementWithExpiry(
      currentRateLimitWindowKey(),
      RATE_LIMIT_WINDOW_SECONDS,
    );
    if (count > RATE_LIMIT_MAX_REQUESTS) {
      // Fixed windows don't carry an exact "oldest request" timestamp
      // the way the sliding window does — retry-after is approximated
      // as the remaining time in the current window.
      const windowStart = Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS;
      const retryAfterMs = windowStart + RATE_LIMIT_WINDOW_MS - Date.now();
      throw new RateLimitExceededError(retryAfterMs);
    }
    return;
  } catch (error) {
    if (error instanceof RateLimitExceededError) throw error;
    // Redis unreachable/unconfigured — fall back rather than fail open
    // entirely, so a single process still can't hammer GitHub.
    assertWithinInMemoryRateLimit();
  }
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string; type?: string }>;
}

/**
 * Executes a single GraphQL query/mutation against the GitHub v4 API.
 *
 * @throws {RateLimitExceededError} if calling this would exceed our own
 *   self-imposed 60/hr budget — thrown before any network call is made.
 * @throws {GitHubGraphQLError} on a non-2xx HTTP response or a GraphQL
 *   `errors` array in an otherwise-200 response.
 */
export async function githubGraphQL<T = unknown>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const token = process.env.GITHUB_SERVER_TOKEN?.trim();
  if (!token) throw new GitHubAuthenticationError('missing');

  await assertWithinRateLimit();

  const response = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 401) throw new GitHubAuthenticationError('rejected');

  if (!response.ok) {
    throw new GitHubGraphQLError(
      `GitHub GraphQL request failed with status ${response.status}`,
      response.status,
    );
  }

  const json = (await response.json()) as GraphQLResponse<T>;

  if (json.errors?.length) {
    throw new GitHubGraphQLError(
      json.errors.map((e) => e.message).join('; '),
      response.status,
      json.errors,
    );
  }

  if (!json.data) {
    throw new GitHubGraphQLError('GitHub GraphQL response contained no data.', response.status);
  }

  return json.data;
}

/**
 * Exposed for tests/diagnostics — how many calls are left in the
 * *in-memory fallback* window specifically. Doesn't reflect the shared
 * Redis counter's state (Redis has no "remaining" concept exposed here,
 * just the raw count) — this is intentionally the same contract the
 * tests already relied on, since tests run without real Redis
 * credentials and always exercise the fallback path.
 */
export function getRemainingBudget(): number {
  const now = Date.now();
  const active = requestTimestamps.filter((t) => now - t <= RATE_LIMIT_WINDOW_MS);
  return Math.max(0, RATE_LIMIT_MAX_REQUESTS - active.length);
}

/** Exposed for tests — resets the in-memory fallback window. Do not call from app code. */
export function __resetRateLimitForTests(): void {
  requestTimestamps.length = 0;
}
