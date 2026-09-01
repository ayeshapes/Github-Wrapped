/**
 * #h18 — abuse protection on `/api/wrapped`, on top of (not instead of)
 * the already-documented 55/hr GitHub-side budget (docs §1.3). That
 * budget protects GitHub's API from this app; this protects the app's
 * *own* compute — the Claude personality call, framework-detection
 * fetches across up to `FRAMEWORK_DETECTION_REPO_LIMIT` repos, etc. —
 * from a single client hammering the endpoint before GitHub's per-hour
 * budget would even kick in.
 *
 * Fixed-window counter, in-memory `Map`, one process — deliberately the
 * simplest thing that actually stops a runaway client, not a
 * distributed rate-limiting system. That's a real limitation, stated
 * rather than hidden: on a multi-instance/serverless deployment each
 * instance holds its own counter, so the *effective* limit across the
 * whole fleet is `limit * instanceCount`, not `limit`. Good enough to
 * stop one client hitting one instance repeatedly; NOT a substitute for
 * a shared store (Upstash Redis, etc.) if/when the app scales past one
 * instance and needs a hard global cap. See the integration note at the
 * bottom for both the current wiring and that future swap.
 */

export interface RateLimitConfig {
  /** Max requests allowed per window, per key. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Requests remaining in the current window for this key; never negative. */
  remaining: number;
  /** Unix ms timestamp when this key's window resets. */
  resetAt: number;
}

interface WindowState {
  windowStart: number;
  count: number;
}

export class RateLimiter {
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly windows = new Map<string, WindowState>();

  constructor(config: RateLimitConfig) {
    if (config.limit <= 0) throw new Error('RateLimiter: limit must be > 0');
    if (config.windowMs <= 0) throw new Error('RateLimiter: windowMs must be > 0');
    this.limit = config.limit;
    this.windowMs = config.windowMs;
  }

  /**
   * Records one request for `key` and reports whether it's allowed.
   * `now` is injectable (defaults to `Date.now()`) purely so tests don't
   * need fake timers or real `sleep()` calls to cross a window boundary.
   */
  check(key: string, now: number = Date.now()): RateLimitResult {
    const existing = this.windows.get(key);

    if (!existing || now - existing.windowStart >= this.windowMs) {
      // First request for this key, or its previous window has expired
      // — start a fresh window regardless of what the old count was.
      this.windows.set(key, { windowStart: now, count: 1 });
      return { allowed: true, remaining: this.limit - 1, resetAt: now + this.windowMs };
    }

    const resetAt = existing.windowStart + this.windowMs;

    if (existing.count >= this.limit) {
      return { allowed: false, remaining: 0, resetAt };
    }

    existing.count += 1;
    return { allowed: true, remaining: this.limit - existing.count, resetAt };
  }

  /**
   * Drops windows that have already expired. Call this periodically
   * (e.g. from a `setInterval` alongside the limiter, or opportunistically
   * on some other periodic task) in a long-running process so one-off
   * keys — a burst of distinct IPs/usernames that each only ever show up
   * once — don't accumulate in `windows` forever. Not called automatically
   * by `check()`, so a process that never sweeps just keeps the (small)
   * per-key entries around, which is safe but not memory-optimal.
   */
  sweep(now: number = Date.now()): void {
    for (const [key, state] of this.windows) {
      if (now - state.windowStart >= this.windowMs) {
        this.windows.delete(key);
      }
    }
  }

  /** Test/ops escape hatch — clears one key's window. Not used by `check()` itself. */
  reset(key: string): void {
    this.windows.delete(key);
  }
}

/*
 * ---------------------------------------------------------------------
 * INTEGRATION NOTE — not applied, since app/api/wrapped/route.ts isn't
 * available to edit directly. To wire this up:
 *
 *   import { NextResponse } from 'next/server';
 *   import { RateLimiter } from '@/lib/rate-limit';
 *
 *   // Module scope, NOT inside the handler — a limiter constructed
 *   // per-request would reset its counters on every single call and
 *   // never actually limit anything. Survives across requests as long
 *   // as this instance/process stays warm.
 *   const wrappedRateLimiter = new RateLimiter({ limit: 10, windowMs: 60_000 });
 *
 *   export async function POST(request: Request) {
 *     const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
 *     const { allowed, remaining, resetAt } = wrappedRateLimiter.check(ip);
 *
 *     if (!allowed) {
 *       return NextResponse.json(
 *         { error: 'Too many requests — try again shortly.' },
 *         {
 *           status: 429,
 *           headers: {
 *             'Retry-After': String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))),
 *             'X-RateLimit-Remaining': String(remaining),
 *           },
 *         },
 *       );
 *     }
 *
 *     // ...existing handler...
 *   }
 *
 * Pick the key deliberately:
 * - `x-forwarded-for` alone is spoofable by the caller and, behind some
 *   proxies/CDNs, shared by many unrelated real users — swap in
 *   whatever the hosting layer's actual trusted client id is if one
 *   exists (Vercel's `request.ip`, a platform-injected header, etc.).
 * - If the specific abuse pattern that matters is "one client
 *   re-requesting the same profile repeatedly" rather than raw request
 *   volume, key on `${ip}:${username}` instead of `ip` alone.
 * - `limit`/`windowMs` above (10/min) are a starting guess, not a
 *   measured number — tune against real traffic once this ships.
 *
 * FUTURE SWAP — shared store instead of in-memory: if the app runs
 * multiple instances and the in-memory limit's per-instance effective
 * multiplication becomes a real problem, replace the `RateLimiter`
 * instance above with a client against a shared store (e.g.
 * `@upstash/ratelimit` + `@upstash/redis`) implementing the same
 * `check(key): RateLimitResult` shape — the route handler code above
 * doesn't need to change, only what `wrappedRateLimiter` is.
 * ---------------------------------------------------------------------
 */
