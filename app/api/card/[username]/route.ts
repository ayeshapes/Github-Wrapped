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
 */

import { ImageResponse } from 'next/og';
import { cache } from '@/lib/cache';
import { loadShareCardFonts } from '@/lib/og/fonts';
import { toShareCardData, type WrappedSnapshotLike } from '@/lib/og/snapshot-mapper';
import { SHARE_CARD_DIMENSIONS, type ShareCardVariant } from '@/lib/og/types';
import { ShareCard } from '@/components/ShareCard';

export const runtime = 'edge';

/** Edge-cache the PNG for a day, and let CDNs keep serving a stale copy for a week while a fresh one regenerates in the background. */
const CACHE_CONTROL = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';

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

  const data = toShareCardData(snapshot);
  const { width, height } = SHARE_CARD_DIMENSIONS[variant];
  const fonts = await loadShareCardFonts();

  return new ImageResponse(ShareCard({ data, variant }), {
    width,
    height,
    fonts,
    headers: { 'Cache-Control': CACHE_CONTROL },
  });
}
