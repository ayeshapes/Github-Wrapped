import { describe, expect, it } from 'vitest';
import { wrappedKey, WRAPPED_TTL_SECONDS } from '@/lib/cache';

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
