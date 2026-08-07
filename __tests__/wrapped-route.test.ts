import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/wrapped/route';
import { cache } from '@/lib/cache';
import { assembleWrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import {
  GitHubGraphQLError,
  RateLimitExceededError,
  UserNotFoundError,
} from '@/lib/github/graphql-client';

vi.mock('@/lib/cache', () => ({
  cache: {
    get: vi.fn(),
    set: vi.fn(),
    wrappedKey: (username: string, year: number) => `wrapped:${username.toLowerCase()}:${year}`,
  },
}));

vi.mock('@/lib/wrapped/assemble-snapshot', () => ({
  assembleWrappedSnapshot: vi.fn(),
}));

const mockedCacheGet = vi.mocked(cache.get);
const mockedCacheSet = vi.mocked(cache.set);
const mockedAssemble = vi.mocked(assembleWrappedSnapshot);

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function postRequest(body: unknown): Request {
  return new Request('http://localhost/api/wrapped', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/wrapped', () => {
  it('rejects a missing username with 400', async () => {
    const response = await POST(postRequest({}));
    expect(response.status).toBe(400);
    expect(mockedAssemble).not.toHaveBeenCalled();
  });

  it('rejects an invalid username with 400', async () => {
    const response = await POST(postRequest({ username: 'not a valid username!!' }));
    expect(response.status).toBe(400);
    expect(mockedAssemble).not.toHaveBeenCalled();
  });

  it('rejects a non-JSON body with 400', async () => {
    const response = await POST(
      new Request('http://localhost/api/wrapped', { method: 'POST', body: 'not json' }),
    );
    expect(response.status).toBe(400);
  });

  it('returns a cached snapshot without calling the pipeline', async () => {
    mockedCacheGet.mockResolvedValue({ username: 'octocat', cached: true });

    const response = await POST(postRequest({ username: 'octocat', year: 2026 }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ username: 'octocat', cached: true });
    expect(mockedAssemble).not.toHaveBeenCalled();
    expect(mockedCacheGet).toHaveBeenCalledWith('wrapped:octocat:2026');
  });

  it('runs the pipeline and caches the result on a cache miss', async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockedAssemble.mockResolvedValue({
      username: 'octocat',
      level: { tier: 'Builder', score: 30 },
    } as never);

    const response = await POST(postRequest({ username: 'octocat', year: 2026 }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.username).toBe('octocat');
    expect(mockedAssemble).toHaveBeenCalledWith('octocat', 2026);
    expect(mockedCacheSet).toHaveBeenCalledWith(
      'wrapped:octocat:2026',
      expect.objectContaining({ username: 'octocat' }),
    );
  });

  it('falls back to regenerating when the cache read fails (Redis outage)', async () => {
    mockedCacheGet.mockRejectedValue(new Error('ECONNREFUSED'));
    mockedAssemble.mockResolvedValue({ username: 'octocat' } as never);

    const response = await POST(postRequest({ username: 'octocat', year: 2026 }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.username).toBe('octocat');
    expect(mockedAssemble).toHaveBeenCalledWith('octocat', 2026);
  });

  it('still returns the snapshot when the cache write fails after a successful pipeline run', async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockedCacheSet.mockRejectedValue(new Error('ECONNREFUSED'));
    mockedAssemble.mockResolvedValue({ username: 'octocat' } as never);

    const response = await POST(postRequest({ username: 'octocat', year: 2026 }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.username).toBe('octocat');
  });

  it('defaults year to the current UTC year when omitted', async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockedAssemble.mockResolvedValue({ username: 'octocat' } as never);

    await POST(postRequest({ username: 'octocat' }));

    const expectedYear = new Date().getUTCFullYear();
    expect(mockedAssemble).toHaveBeenCalledWith('octocat', expectedYear);
  });

  it('returns 404 when the underlying pipeline reports the user was not found', async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockedAssemble.mockRejectedValue(new UserNotFoundError('ghost'));

    const response = await POST(postRequest({ username: 'ghost' }));
    expect(response.status).toBe(404);
  });

  it('returns 429 with Retry-After when the local rate limit is exhausted', async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockedAssemble.mockRejectedValue(new RateLimitExceededError(30_000));

    const response = await POST(postRequest({ username: 'octocat' }));
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('30');
  });

  it('returns 502 on an upstream GitHub GraphQL error', async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockedAssemble.mockRejectedValue(new GitHubGraphQLError('boom', 500));

    const response = await POST(postRequest({ username: 'octocat' }));
    expect(response.status).toBe(502);
  });

  it('returns 500 on an unexpected error', async () => {
    mockedCacheGet.mockResolvedValue(null);
    mockedAssemble.mockRejectedValue(new TypeError('unexpected'));

    const response = await POST(postRequest({ username: 'octocat' }));
    expect(response.status).toBe(500);
  });
});
