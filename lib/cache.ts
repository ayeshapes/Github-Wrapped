import { Redis } from '@upstash/redis';

/**
 * Thin wrapper around Upstash Redis (REST-based, so it works fine from
 * serverless/edge as well as node). Everything the app caches goes through
 * here so the key convention and default TTL live in exactly one place.
 */
let redis: Redis | undefined;

// Build only when configured, after startup tools have loaded .env files.
// With no shared cache, snapshot generation still works but sharing does not.
function getRedis(): Redis | undefined {
  if (redis) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return undefined;

  redis = new Redis({ url, token });
  return redis;
}

/** Default TTL for a generated wrapped snapshot: 24 hours, in seconds. */
export const WRAPPED_TTL_SECONDS = 60 * 60 * 24;

/** Builds the cache key for a user's wrapped snapshot for a given year. */
export function wrappedKey(username: string, year: number): string {
  return `wrapped:${username.toLowerCase()}:${year}`;
}

/**
 * Reads a JSON value back out of the cache. Returns null on a cache miss,
 * if the stored value fails to parse, OR if Redis itself is unreachable/
 * misconfigured (e.g. UPSTASH_REDIS_REST_URL/TOKEN unset in local dev) —
 * all treated as a miss rather than a thrown error, the same way the
 * GitHub rate limiter in graphql-client.ts degrades gracefully instead
 * of failing outright. Caching is an optimization; a Redis outage
 * shouldn't take down wrapped generation itself.
 */
export async function get<T>(key: string): Promise<T | null> {
  try {
    const value = await getRedis()?.get<T>(key);
    return value ?? null;
  } catch (error) {
    console.error('Redis get failed — treating as a cache miss:', error);
    return null;
  }
}

/**
 * Stores a JSON-serializable value under `key`. Defaults to the 24h
 * wrapped-snapshot TTL; pass `ttlSeconds` to override (e.g. shorter TTLs
 * for rate-limit counters), or `null` to store without expiry.
 *
 * Swallows Redis errors (logged, not thrown) for the same reason `get`
 * does — a failed *write* to the cache should mean "this response won't
 * be cached," not "fail the request that already successfully computed
 * a result."
 */
export async function set<T>(
  key: string,
  value: T,
  ttlSeconds: number | null = WRAPPED_TTL_SECONDS,
): Promise<void> {
  try {
    const client = getRedis();
    if (!client) return;

    if (ttlSeconds === null) {
      await client.set(key, value);
    } else {
      await client.set(key, value, { ex: ttlSeconds });
    }
  } catch (error) {
    console.error('Redis set failed — response will not be cached:', error);
  }
}

/** Deletes a key when the shared cache is configured. */
export async function del(key: string): Promise<void> {
  await getRedis()?.del(key);
}

/**
 * Atomically increments a counter and sets its TTL on the first
 * increment only (so concurrent callers racing to create the key don't
 * each reset the expiry). Used for the shared, multi-instance GitHub
 * rate-limit counter in lib/github/graphql-client.ts — INCR is atomic
 * in Redis, which a plain get-then-set from multiple serverless
 * instances would not be.
 *
 * Returns the counter's new value after incrementing. Throws if there is
 * no shared cache so callers can fall back to the process-local limiter.
 */
export async function incrementWithExpiry(key: string, ttlSeconds: number): Promise<number> {
  const client = getRedis();
  if (!client) throw new Error('Upstash Redis is not configured.');

  const count = await client.incr(key);
  if (count === 1) {
    await client.expire(key, ttlSeconds);
  }
  return count;
}

export const cache = { get, set, del, incrementWithExpiry, wrappedKey, WRAPPED_TTL_SECONDS };
export default cache;

/**
 * Thin, snapshot-specific convenience wrappers around `get`/`set` using
 * the shared `wrappedKey` convention. Kept separate from the generic
 * helpers above so route code (`app/api/wrapped/route.ts`) doesn't have
 * to know the key format or default TTL itself.
 */
export async function getCachedSnapshot<T>(username: string, year: number): Promise<T | null> {
  return get<T>(wrappedKey(username, year));
}

export async function setCachedSnapshot<T>(
  username: string,
  year: number,
  snapshot: T,
): Promise<void> {
  await set(wrappedKey(username, year), snapshot);
}
