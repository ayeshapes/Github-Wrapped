import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { wrappedKey, WRAPPED_TTL_SECONDS } from '@/lib/cache';

const redisMocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  incr: vi.fn(),
  expire: vi.fn(),
  constructor: vi.fn(),
}));

vi.mock('@upstash/redis', () => ({
  Redis: class {
    constructor(options: unknown) {
      redisMocks.constructor(options);
    }

    get = redisMocks.get;
    set = redisMocks.set;
    del = redisMocks.del;
    incr = redisMocks.incr;
    expire = redisMocks.expire;
  },
}));

describe('cache key convention', () => {
  it('builds the wrapped:{username}:{year} key', () => {
    expect(wrappedKey('octocat', 2026)).toBe('wrapped:octocat:2026');
  });

  it('lowercases the username so casing does not fragment the cache', () => {
    expect(wrappedKey('OctoCat', 2026)).toBe('wrapped:octocat:2026');
  });

  it('defaults the TTL to 24 hours', () => {
    expect(WRAPPED_TTL_SECONDS).toBe(60 * 60 * 24);
  });
});

describe('optional Redis connection', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    [undefined, undefined],
    ['', '  '],
    ['https://redis.example.test', undefined],
    [undefined, 'sample-token'],
  ])('does not create a Redis client without a complete configuration', async (url, token) => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', url);
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', token);
    const { cache, getCachedSnapshot, setCachedSnapshot } = await import('@/lib/cache');

    await expect(getCachedSnapshot('OctoCat', 2026)).resolves.toBeNull();
    await expect(
      setCachedSnapshot('OctoCat', 2026, { username: 'octocat' }),
    ).resolves.toBeUndefined();
    await expect(cache.del('wrapped:octocat:2026')).resolves.toBeUndefined();
    await expect(cache.incrementWithExpiry('budget', 3600)).rejects.toThrow('not configured');
    expect(redisMocks.constructor).not.toHaveBeenCalled();
  });

  it('reuses an initialized cache and applies the snapshot TTL', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.test');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'sample-token');
    const { getCachedSnapshot, setCachedSnapshot } = await import('@/lib/cache');
    const snapshot = { username: 'octocat' };
    redisMocks.get.mockResolvedValue(snapshot);

    expect(redisMocks.constructor).not.toHaveBeenCalled();
    await setCachedSnapshot('OctoCat', 2026, snapshot);
    await expect(getCachedSnapshot('octocat', 2026)).resolves.toEqual(snapshot);
    expect(redisMocks.constructor).toHaveBeenCalledExactlyOnceWith({
      url: 'https://redis.example.test',
      token: 'sample-token',
    });
    expect(redisMocks.set).toHaveBeenCalledExactlyOnceWith('wrapped:octocat:2026', snapshot, {
      ex: WRAPPED_TTL_SECONDS,
    });
    expect(redisMocks.get).toHaveBeenCalledExactlyOnceWith('wrapped:octocat:2026');
  });
});
