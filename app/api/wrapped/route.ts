/**
 * #h20 — POST /api/wrapped, with rate limiting per lib/rate-limit.ts's
 * integration note and the caching contract assemble-snapshot.ts already
 * documents ("Callers own caching ... checks lib/cache.ts before calling
 * this and writes the result back after").
 *
 * ASSUMPTION FLAGGED: `lib/cache.ts` isn't included in this changeset, so
 * the calls below (`getCachedSnapshot` / `setCachedSnapshot`) are written
 * to match the shape assemble-snapshot.ts's doc comment implies. If your
 * actual lib/cache.ts exports different names/signatures, adjust the two
 * calls marked below — nothing else in this file depends on that shape.
 */
import { NextResponse } from 'next/server';
import { RateLimiter } from '@/lib/rate-limit';
import { assembleWrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getCachedSnapshot, setCachedSnapshot } from '@/lib/cache';
import { UserNotFoundError, RateLimitExceededError, GitHubGraphQLError, GitHubAuthenticationError } from '@/lib/github/graphql-client';

// Module scope, NOT inside the handler — see lib/rate-limit.ts's doc
// comment on why a per-request instance would never actually limit
// anything. 10/min per key is a starting guess (see that same file);
// tune once this has real traffic to look at.
const wrappedRateLimiter = new RateLimiter({ limit: 10, windowMs: 60_000 });

// Sweep expired one-off keys periodically so `windows` doesn't grow
// unbounded over the life of a long-running instance (#h23). Guarded so
// hot-reload in dev doesn't stack up multiple intervals.
declare global {
  // eslint-disable-next-line no-var
  var __wrappedRateLimiterSweepInterval: ReturnType<typeof setInterval> | undefined;
}
if (!globalThis.__wrappedRateLimiterSweepInterval) {
  globalThis.__wrappedRateLimiterSweepInterval = setInterval(
    () => wrappedRateLimiter.sweep(),
    5 * 60_000,
  );
}

interface WrappedRequestBody {
  username?: unknown;
  year?: unknown;
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  // --- Rate limit -----------------------------------------------------
  // `x-forwarded-for` is spoofable by the direct caller and, behind some
  // proxies/CDNs, shared by many unrelated real users — this is a
  // starting point, not a hardened client identity. Swap in the hosting
  // platform's actual trusted client id if one exists (e.g. Vercel's
  // `request.ip` / a platform-injected header) before this is load-bearing.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';

  // Keyed on IP alone, not `${ip}:${username}`: the thing this protects
  // against (see lib/rate-limit.ts's module doc comment) is a single
  // client hammering the endpoint and burning the app's own compute
  // (the Claude personality call, framework-detection fetches, etc.)
  // before GitHub's per-hour budget would even kick in — that's raw
  // request volume from one caller, not "the same profile requested
  // repeatedly." Revisit if the abuse pattern actually seen in
  // production turns out to be the latter instead.
  const { allowed, remaining, resetAt } = wrappedRateLimiter.check(ip);

  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests — try again shortly.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))),
          'X-RateLimit-Remaining': String(remaining),
        },
      },
    );
  }

  // --- Parse + validate body -------------------------------------------
  let body: WrappedRequestBody;
  try {
    body = await request.json();
  } catch {
    return jsonError('Request body must be valid JSON.', 400);
  }

  const { username, year } = body;

  if (typeof username !== 'string' || username.trim().length === 0) {
    return jsonError('`username` is required and must be a non-empty string.', 400);
  }
  // GitHub usernames: letters, digits, single hyphens, no leading/trailing
  // hyphen, max 39 chars. Reject anything else before it ever reaches a
  // GitHub query or a cache key.
  if (!/^[a-zA-Z\d](?:[a-zA-Z\d]|-(?=[a-zA-Z\d])){0,38}$/.test(username)) {
    return jsonError('`username` is not a valid GitHub username.', 400);
  }

  if (typeof year !== 'number' || !Number.isInteger(year)) {
    return jsonError('`year` is required and must be an integer.', 400);
  }
  const currentYear = new Date().getUTCFullYear();
  // GitHub's founding year — nothing "wrapped" can predate the platform.
  if (year < 2008 || year > currentYear) {
    return jsonError(`\`year\` must be between 2008 and ${currentYear}.`, 400);
  }

  // --- Cache check, then assemble on miss -------------------------------
  try {
    const cached = await getCachedSnapshot(username, year);
    if (cached) {
      return NextResponse.json(cached, {
        headers: { 'X-RateLimit-Remaining': String(remaining) },
      });
    }

    const snapshot = await assembleWrappedSnapshot(username, year);
    await setCachedSnapshot(username, year, snapshot);

    return NextResponse.json(snapshot, {
      headers: { 'X-RateLimit-Remaining': String(remaining) },
    });
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      return jsonError(`No GitHub user found for "${username}".`, 404);
    }
    if (error instanceof RateLimitExceededError) {
      // The *GitHub-side* 55/hr budget (docs §1.3) — distinct from the
      // per-client limiter above, which is this app's own compute budget.
      return jsonError('GitHub API budget exhausted for this hour — try again later.', 503);
    }
    if (error instanceof GitHubAuthenticationError) {
      console.error('GitHub GraphQL credentials:', error.message);
      return jsonError('GitHub Wrapped is not configured to fetch new profiles right now.', 503);
    }

    if (error instanceof GitHubGraphQLError) {
      // Preserve upstream query/service diagnostics on the server only.
      console.error('GitHub GraphQL request failed:', error.status, error.message, error.errors);
      return jsonError('GitHub returned an unexpected error. Please try again.', 502);
    }

    // Unknown/unexpected failure — don't leak internals to the client,
    // but do let it surface server-side (replace with your logger).
    console.error('assembleWrappedSnapshot failed unexpectedly:', error);
    return jsonError('Something went wrong generating your wrapped.', 500);
  }
}
