import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/wrapped/route';
import { assembleWrappedSnapshot, type WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getCachedSnapshot, setCachedSnapshot } from '@/lib/cache';
import { UserNotFoundError, RateLimitExceededError, GitHubGraphQLError, GitHubAuthenticationError } from '@/lib/github/graphql-client';

vi.mock('@/lib/wrapped/assemble-snapshot', () => ({
  assembleWrappedSnapshot: vi.fn(),
}));
vi.mock('@/lib/cache', () => ({
  getCachedSnapshot: vi.fn(),
  setCachedSnapshot: vi.fn(),
}));

const mockedAssemble = vi.mocked(assembleWrappedSnapshot);
const mockedGetCached = vi.mocked(getCachedSnapshot);
const mockedSetCached = vi.mocked(setCachedSnapshot);

// Each test gets its own IP by default so the module-scoped rate limiter
// (a real, stateful singleton — not mocked) can't leak request counts
// between unrelated tests regardless of run order. Tests that
// specifically exercise the limiter pass an explicit shared `ip`.
let ipCounter = 1;
function nextTestIp(): string {
  ipCounter += 1;
  return `198.51.100.${ipCounter}`;
}

function makeRequest(body: unknown, ip: string = nextTestIp()) {
  return new Request('http://localhost/api/wrapped', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

const fakeSnapshot = { username: 'octocat', year: 2026 } as unknown as WrappedSnapshot;

beforeEach(() => {
  mockedGetCached.mockResolvedValue(null);
  mockedAssemble.mockResolvedValue(fakeSnapshot);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('POST /api/wrapped', () => {
  it('returns a fresh snapshot on a cache miss and writes it back', async () => {
    const res = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(fakeSnapshot);
    expect(mockedAssemble).toHaveBeenCalledWith('octocat', 2026);
    expect(mockedSetCached).toHaveBeenCalledWith('octocat', 2026, fakeSnapshot);
  });

  it('returns a cached snapshot without calling assembleWrappedSnapshot', async () => {
    mockedGetCached.mockResolvedValue(fakeSnapshot);
    const res = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(fakeSnapshot);
    expect(mockedAssemble).not.toHaveBeenCalled();
  });

  it('rejects a missing username', async () => {
    const res = await POST(makeRequest({ year: 2026 }));
    expect(res.status).toBe(400);
  });

  it('rejects an invalid GitHub username (leading hyphen)', async () => {
    const res = await POST(makeRequest({ username: '-bad', year: 2026 }));
    expect(res.status).toBe(400);
  });

  it('rejects a non-integer year', async () => {
    const res = await POST(makeRequest({ username: 'octocat', year: 2026.5 }));
    expect(res.status).toBe(400);
  });

  it('rejects a year before GitHub existed', async () => {
    const res = await POST(makeRequest({ username: 'octocat', year: 2007 }));
    expect(res.status).toBe(400);
  });

  it('rejects malformed JSON bodies', async () => {
    const req = new Request('http://localhost/api/wrapped', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.1' },
      body: '{not json',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('maps UserNotFoundError to 404', async () => {
    mockedAssemble.mockRejectedValue(new UserNotFoundError('ghost'));
    const res = await POST(makeRequest({ username: 'ghost', year: 2026 }));
    expect(res.status).toBe(404);
  });

  it('maps RateLimitExceededError (GitHub-side budget) to 503', async () => {
    mockedAssemble.mockRejectedValue(new RateLimitExceededError(60_000));
    const res = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    expect(res.status).toBe(503);
  });

  it.each(['missing', 'rejected'] as const)('reports %s GitHub credentials without exposing configuration details', async (reason) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockedAssemble.mockRejectedValue(new GitHubAuthenticationError(reason));
    const res = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'GitHub Wrapped is not configured to fetch new profiles right now.' });
  });

  it('maps GitHubGraphQLError to 502', async () => {
    mockedAssemble.mockRejectedValue(new GitHubGraphQLError('boom'));
    const res = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    expect(res.status).toBe(502);
  });

  it('maps an unknown error to 500 without leaking internals', async () => {
    mockedAssemble.mockRejectedValue(new Error('some internal detail'));
    const res = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).not.toContain('some internal detail');
  });

  it('allows the 10th request and denies the 11th within the same window, from the same IP', async () => {
    const ip = nextTestIp();
    for (let i = 0; i < 10; i++) {
      const res = await POST(makeRequest({ username: 'octocat', year: 2026 }, ip));
      expect(res.status).toBe(200);
    }
    const denied = await POST(makeRequest({ username: 'octocat', year: 2026 }, ip));
    expect(denied.status).toBe(429);
    expect(denied.headers.get('Retry-After')).not.toBeNull();
  });

  it('tracks separate IPs independently for rate limiting', async () => {
    const resA = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    const resB = await POST(makeRequest({ username: 'octocat', year: 2026 }));
    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);
  });
});
