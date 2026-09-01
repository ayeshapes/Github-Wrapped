/**
 * GET /api/card/[username]?variant=landscape|square&year=YYYY
 *
 * Renders the share card (#l38a52 landscape 1200×630, #m91e76 square
 * 1080×1080) as a PNG via Satori/`ImageResponse`, matching docs §2.1:
 * generated on request, no separate image storage, cacheable at the
 * CDN edge via the response's Cache-Control header.
 *
 * Data source: this route reads a previously-cached wrapped snapshot
 * (`lib/cache.ts`, keyed by `wrappedKey(username, year)`) rather than
 * recomputing stats itself — recomputation means a GitHub + Claude API
 * round trip, which belongs to the `/api/wrapped` route (Epic 2/3),
 * not to image rendering. If nothing's cached yet for that
 * username/year, this returns 404 rather than a broken or blank image.
 *
 * Cache-busting (#share-card-stale-preview): the on-page `<img>` in
 * `/u/[username]` and this route's download links both hit this exact
 * URL, and a long `stale-while-revalidate` window used to mean a
 * browser/CDN could keep serving PNG bytes rendered from a *previous*
 * snapshot (or a previous, buggier version of `ShareCard`) for up to a
 * week after a user regenerated their wrapped — the on-page preview
 * would look stale/broken while a fresh direct request (e.g. right
 * after the background revalidation completes) would already show the
 * corrected render, which is exactly the "site looks wrong, download
 * looks right" symptom this used to produce. The fix is to make the
 * cache key's *validity* track the snapshot rather than the clock:
 * `snapshot.generatedAt` becomes the ETag, so a conditional request
 * only 304s when it's for the exact snapshot that was last rendered,
 * and the `stale-while-revalidate` window is cut way down since
 * `ImageResponse` here is cheap (no GitHub/Claude calls — the snapshot
 * is already sitting in Redis) and doesn't need day(s) of staleness
 * tolerance to stay fast.
 */

import { ImageResponse } from 'next/og';
import { cache } from '@/lib/cache';
import { loadShareCardFonts } from '@/lib/og/fonts';
import { toShareCardData, type WrappedSnapshotLike } from '@/lib/og/snapshot-mapper';
import { SHARE_CARD_DIMENSIONS, type ShareCardVariant } from '@/lib/og/types';
import { ShareCard } from '@/components/ShareCard';

export const runtime = 'edge';

/**
 * Short browser/CDN cache with a short revalidation tail — long enough
 * to absorb bursts of repeat views, short enough that a regenerated
 * snapshot (new `generatedAt`, new ETag) shows up on the very next
 * view rather than lingering stale for hours or days.
 */
const CACHE_CONTROL = 'public, max-age=60, s-maxage=300, stale-while-revalidate=300';

function parseVariant(searchParams: URLSearchParams): ShareCardVariant {
  return searchParams.get('variant') === 'square' ? 'square' : 'landscape';
}

function parseYear(searchParams: URLSearchParams): number {
  const raw = searchParams.get('year');
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) ? parsed : new Date().getUTCFullYear();
}

export async function GET(request: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const { searchParams } = new URL(request.url);
  const variant = parseVariant(searchParams);
  const year = parseYear(searchParams);

  const snapshot = await cache.get<WrappedSnapshotLike>(cache.wrappedKey(username, year));

  if (!snapshot) {
    return Response.json(
      {
        error: `No wrapped snapshot found for "${username}" (${year}). Generate one via /api/wrapped first.`,
      },
      { status: 404 },
    );
  }

  // The ETag is derived from the snapshot's own generation timestamp
  // (falling back to username/variant/year so an older cached snapshot
  // shape without `generatedAt` still gets a stable, if coarser, tag)
  // rather than from anything time-based — it changes exactly when the
  // rendered bytes would change, and stays the same otherwise even
  // across many requests for the same still-cached snapshot.
  const etag = `"card-${username}-${year}-${variant}-${snapshot.generatedAt ?? 'v1'}"`;
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { 'Cache-Control': CACHE_CONTROL, ETag: etag } });
  }

  const data = toShareCardData(snapshot);
  const { width, height } = SHARE_CARD_DIMENSIONS[variant];
  const fonts = await loadShareCardFonts();

  return new ImageResponse(ShareCard({ data, variant }), {
    width,
    height,
    fonts,
    headers: { 'Cache-Control': CACHE_CONTROL, ETag: etag },
  });
}
