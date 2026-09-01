import { describe, expect, it } from 'vitest';
import { RateLimiter } from '@/lib/rate-limit';

describe('RateLimiter', () => {
  it('allows requests up to the limit and denies the next one', () => {
    const limiter = new RateLimiter({ limit: 3, windowMs: 1000 });
    const now = 0;

    expect(limiter.check('a', now)).toEqual({ allowed: true, remaining: 2, resetAt: 1000 });
    expect(limiter.check('a', now)).toEqual({ allowed: true, remaining: 1, resetAt: 1000 });
    expect(limiter.check('a', now)).toEqual({ allowed: true, remaining: 0, resetAt: 1000 });
    expect(limiter.check('a', now)).toEqual({ allowed: false, remaining: 0, resetAt: 1000 });
  });

  it('keeps denying within the same window even as more time passes short of the window length', () => {
    const limiter = new RateLimiter({ limit: 1, windowMs: 1000 });

    expect(limiter.check('a', 0).allowed).toBe(true);
    expect(limiter.check('a', 500).allowed).toBe(false);
    expect(limiter.check('a', 999).allowed).toBe(false);
  });

  it('resets once the window has elapsed', () => {
    const limiter = new RateLimiter({ limit: 1, windowMs: 1000 });

    expect(limiter.check('a', 0).allowed).toBe(true);
    expect(limiter.check('a', 999).allowed).toBe(false);
    // Window boundary is exclusive-of-expiry-at-exactly-windowMs.
    expect(limiter.check('a', 1000).allowed).toBe(true);
  });

  it('tracks separate keys independently', () => {
    const limiter = new RateLimiter({ limit: 1, windowMs: 1000 });

    expect(limiter.check('alice', 0).allowed).toBe(true);
    expect(limiter.check('bob', 0).allowed).toBe(true);
    expect(limiter.check('alice', 0).allowed).toBe(false);
    expect(limiter.check('bob', 0).allowed).toBe(false);
  });

  it('reports a resetAt anchored to when the current window started, not the current call', () => {
    const limiter = new RateLimiter({ limit: 5, windowMs: 1000 });

    limiter.check('a', 100);
    const result = limiter.check('a', 600);

    expect(result.resetAt).toBe(1100); // 100 (window start) + 1000
  });

  it('sweep() removes only expired windows, leaving active ones untouched', () => {
    const limiter = new RateLimiter({ limit: 1, windowMs: 1000 });

    limiter.check('expired', 0);
    limiter.check('still-active', 900);

    limiter.sweep(1000);

    // 'expired' window started at 0, expired by 1000 -> swept -> fresh window on next check.
    expect(limiter.check('expired', 1000).allowed).toBe(true);
    // 'still-active' window started at 900, not yet expired at 1000 -> still denies a 2nd request.
    expect(limiter.check('still-active', 1000).allowed).toBe(false);
  });

  it('reset() clears a single key without affecting others', () => {
    const limiter = new RateLimiter({ limit: 1, windowMs: 1000 });

    limiter.check('a', 0);
    limiter.check('b', 0);
    limiter.reset('a');

    expect(limiter.check('a', 0).allowed).toBe(true);
    expect(limiter.check('b', 0).allowed).toBe(false);
  });

  it('rejects a non-positive limit or windowMs at construction time', () => {
    expect(() => new RateLimiter({ limit: 0, windowMs: 1000 })).toThrow();
    expect(() => new RateLimiter({ limit: 5, windowMs: 0 })).toThrow();
    expect(() => new RateLimiter({ limit: -1, windowMs: 1000 })).toThrow();
  });
});
