/**
 * Seeds local dev data: one sample wrapped snapshot for "octocat",
 * written straight to the Redis cache under the same
 * `wrappedKey(username, year)` the real pipeline uses (see
 * lib/wrapped/assemble-snapshot.ts and app/api/wrapped/route.ts). This
 * gives the frontend and `/api/card/[username]` something to render
 * against without needing a real GitHub + Claude round trip.
 *
 * This used to write to Postgres (`users` / `wrapped_snapshots`
 * tables). That schema was dropped as part of #z92c38 — see the
 * "Architecture decisions" section in README.md for why — so this now
 * seeds the cache layer v1 actually uses instead.
 *
 * Usage: npm run cache:seed
 */
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

import { cache } from '../lib/cache';
import type { WrappedSnapshotLike } from '../lib/og/snapshot-mapper';

const SAMPLE_USERNAME = 'octocat';
const SAMPLE_YEAR = 2026;

const sampleSnapshot: WrappedSnapshotLike = {
  username: SAMPLE_USERNAME,
  level: { tier: 'Architect', score: 62 },
  streak: { longest: 47, current: 3 },
  languages: { favorite: 'TypeScript' },
  social: { stars: 1289 },
  heatmap: [
    { date: '2026-01-01', count: 3 },
    { date: '2026-01-02', count: 0 },
    { date: '2026-01-03', count: 5 },
  ],
  personality:
    'You start 10 side projects before breakfast and somehow still finish the important ones.',
};

async function main() {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    console.error(
      '✗ UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not set.\n' +
        '  Copy .env.example to .env.local and fill in your Upstash credentials.',
    );
    process.exit(1);
  }

  const key = cache.wrappedKey(SAMPLE_USERNAME, SAMPLE_YEAR);
  await cache.set(key, sampleSnapshot);

  console.log(`✓ Seeded "${key}" — try /api/card/${SAMPLE_USERNAME}?year=${SAMPLE_YEAR}`);
}

main().catch((err) => {
  console.error('✗ Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
