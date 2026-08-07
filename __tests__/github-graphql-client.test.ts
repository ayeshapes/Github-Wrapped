import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  githubGraphQL,
  getRemainingBudget,
  RateLimitExceededError,
  GitHubGraphQLError,
  __resetRateLimitForTests,
} from '@/lib/github/graphql-client';

// This suite deliberately exercises the in-memory fallback path, not the
// Redis-backed one — but @upstash/redis's REST client also calls the
// global `fetch` this file already mocks for the GitHub GraphQL calls
// below. Without this mock, incrementWithExpiry() would "succeed"
// against whatever mockFetchOnce() last set up (garbage data, but no
// thrown error), so the rate limiter would silently take the Redis
// branch instead of ever falling back — which is exactly what it did
// before this mock was added (fetch call counts came out wrong, and
// the budget-exhaustion test never actually exercised the in-memory
// path it claims to test). Mocking cache.incrementWithExpiry to always
// reject reproduces "Redis unreachable/unconfigured" cleanly, matching
// what actually happens in dev/CI without real Upstash credentials.
vi.mock('@/lib/cache', () => ({
  cache: {
    incrementWithExpiry: vi.fn().mockRejectedValue(new Error('no Redis configured in tests')),
  },
}));

const originalFetch = global.fetch;

afterEach(() => {
  __resetRateLimitForTests();
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

function mockFetchOnce(body: unknown, status = 200) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as unknown as typeof fetch;
}

describe('githubGraphQL', () => {
  it('sends a POST to the GitHub GraphQL endpoint and returns data', async () => {
    mockFetchOnce({ data: { viewer: null } });

    const data = await githubGraphQL<{ viewer: null }>('query { viewer { login } }');

    expect(data).toEqual({ viewer: null });
    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.github.com/graphql',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('throws GitHubGraphQLError on a non-2xx response', async () => {
    mockFetchOnce({}, 401);

    await expect(githubGraphQL('query { viewer { login } }')).rejects.toBeInstanceOf(
      GitHubGraphQLError,
    );
  });

  it('throws GitHubGraphQLError when the response contains a GraphQL errors array', async () => {
    mockFetchOnce({ errors: [{ message: 'Could not resolve to a User' }] });

    await expect(githubGraphQL('query { user(login: "nope") { login } }')).rejects.toThrow(
      /Could not resolve to a User/,
    );
  });

  it('decrements the remaining budget on each call', async () => {
    mockFetchOnce({ data: {} });
    const before = getRemainingBudget();

    await githubGraphQL('query { viewer { login } }');

    expect(getRemainingBudget()).toBe(before - 1);
  });

  it('throws RateLimitExceededError once the local budget is exhausted', async () => {
    mockFetchOnce({ data: {} });
    const budget = getRemainingBudget();

    for (let i = 0; i < budget; i++) {
      await githubGraphQL('query { viewer { login } }');
    }

    expect(getRemainingBudget()).toBe(0);
    await expect(githubGraphQL('query { viewer { login } }')).rejects.toBeInstanceOf(
      RateLimitExceededError,
    );
    // The rejected call must not have hit the network.
    expect(global.fetch).toHaveBeenCalledTimes(budget);
  });
});
