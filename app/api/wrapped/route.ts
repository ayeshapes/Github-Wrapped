/**
 * POST /api/wrapped
 * Body: { "username": string, "year"?: number }
 *
 * The route docs §2.1 describes and §2 shows in the architecture
 * diagram, and the piece `/api/card/[username]` has been waiting on
 * (#y45f07): it's the only thing that ever writes a snapshot under
 * `wrappedKey(username, year)` (lib/cache.ts) — nothing else did
 * before this.
 *
 * Flow, matching docs §2.1 exactly:
 *   1. Check the cache first — a hit returns immediately, no GitHub
 *      or Claude calls at all (docs §1.3: "no persistence beyond
 *      what's needed to avoid re-fetching on refresh").
 *   2. On a miss, run the pipeline synchronously in one request
 *      (`assembleWrappedSnapshot` — repo/language query + calendar +
 *      language evolution + frameworks + score + fun facts + Claude
 *      personality).
 *   3. Cache the result (24h TTL, per lib/cache.ts) and return it.
 *
 * No job IDs, no polling, no queue — one request, matching docs §1.2's
 * 3–8s budget. Runs on the edge runtime (same as `/api/card`): every
 * dependency here is a plain `fetch` call (GitHub GraphQL, the Claude
 * API, Upstash's REST API), and there's no Node-only driver like `pg`
 * left in the picture to require the Node runtime — see the
 * "Architecture decisions" section in README.md (#z92c38).
 */

import { NextResponse } from 'next/server';
import { cache } from '@/lib/cache';
import { assembleWrappedSnapshot, type WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import {
  GitHubGraphQLError,
  RateLimitExceededError,
  UserNotFoundError,
} from '@/lib/github/graphql-client';
import { isValidGitHubUsername } from '@/lib/github/username';

export const runtime = 'edge';

interface WrappedRequestBody {
  username?: unknown;
  year?: unknown;
}

function currentYear(): number {
  return new Date().getUTCFullYear();
}

function parseYear(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : currentYear();
}

export async function POST(request: Request) {
  let body: WrappedRequestBody;
  try {
    body = (await request.json()) as WrappedRequestBody;
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  if (!username || !isValidGitHubUsername(username)) {
    return NextResponse.json({ error: 'A valid GitHub username is required.' }, { status: 400 });
  }

  const year = parseYear(body.year);
  const cacheKey = cache.wrappedKey(username, year);

  // A Redis outage on the read side shouldn't fail the request — it just
  // means we can't short-circuit, so fall through to regenerating the
  // snapshot from GitHub/Claude instead (same "outage degrades gracefully"
  // policy as app/u/[username]/page.tsx's getSnapshot()).
  let cached: WrappedSnapshot | null = null;
  try {
    cached = await cache.get<WrappedSnapshot>(cacheKey);
  } catch (error) {
    console.error('Cache read failed; proceeding without a cache hit', error);
  }

  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const snapshot = await assembleWrappedSnapshot(username, year);

    // Likewise, a failed cache *write* shouldn't fail a request that
    // otherwise succeeded — the person still gets their wrapped, it just
    // won't be cached for the next viewer until Redis recovers.
    try {
      await cache.set(cacheKey, snapshot);
    } catch (error) {
      console.error('Cache write failed; returning snapshot uncached', error);
    }

    return NextResponse.json(snapshot);
  } catch (error) {
    if (error instanceof RateLimitExceededError) {
      const retryAfterSeconds = Math.ceil(error.retryAfterMs / 1000);
      return NextResponse.json(
        { error: `GitHub rate limit reached. Try again in about ${retryAfterSeconds}s.` },
        { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
      );
    }

    if (error instanceof UserNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    if (error instanceof GitHubGraphQLError) {
      return NextResponse.json(
        { error: 'GitHub is not responding right now. Try again shortly.' },
        { status: 502 },
      );
    }

    console.error('Failed to assemble wrapped snapshot', error);
    return NextResponse.json(
      { error: 'Something went wrong generating this wrapped.' },
      { status: 500 },
    );
  }
}
