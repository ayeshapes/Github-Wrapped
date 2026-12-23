/**
 * #h19 — generic branded fallback image for `/api/card/[username]` when
 * nothing's cached yet for that username/year, instead of a bare 404.
 * A cache miss here isn't a broken profile — it just means nobody's
 * generated that wrapped yet — so the fallback says exactly that
 * ("hasn't been wrapped yet"), not "error" or "not found", and still
 * carries the same dark branding the real cards/story use (see the
 * gradient in components/story/story-reveal.tsx) so a share link never
 * renders as visibly broken while the real card doesn't exist yet.
 *
 * Returns a satori-compatible element tree — the subset `next/og`'s
 * `ImageResponse` can render: plain elements with inline `style` objects,
 * no CSS classes, no external stylesheet, `display: 'flex'` required on
 * every element with children (satori doesn't default to block layout
 * the way a browser does). Sized to the standard 1200x630 OG card
 * dimensions.
 *
 * Deliberately decoupled from the route handler — app/api/card/[username]/route.ts
 * isn't available to edit directly here — see the integration note at
 * the bottom for exactly how to plug this in.
 */
import type { ReactElement } from 'react';

export interface FallbackCardOptions {
  username: string;
}

export const OG_CARD_WIDTH = 1200;
export const OG_CARD_HEIGHT = 630;

/** Horizontal padding reserved on each side of the card content. */
const CARD_SIDE_PADDING = 80;
const USERNAME_MAX_WIDTH = OG_CARD_WIDTH - CARD_SIDE_PADDING * 2;

/**
 * #h21 — the username used to render at a fixed 56px with no shrink logic,
 * which overflows the 1200px card for long GitHub usernames (max 39 chars).
 * Steps the font size down as the (`@`-prefixed) name gets longer, so real
 * long usernames still render fully instead of clipping or wrapping
 * unpredictably in satori. Thresholds are a conservative estimate for a
 * bold sans-serif (~0.6x font-size average character width) with headroom,
 * not an exact text-measurement — `maxWidth` + `textOverflow: 'ellipsis'`
 * on the element itself is the hard backstop in the rare case a threshold
 * still doesn't fit (e.g. an unusually wide character set).
 */
export function computeUsernameFontSize(username: string): number {
  const length = username.length + 1; // '@' prefix
  if (length <= 12) return 56;
  if (length <= 20) return 44;
  if (length <= 28) return 36;
  return 28; // covers up to the 39-char GitHub max
}

export function buildFallbackCard({ username }: FallbackCardOptions): ReactElement {
  return (
    <div
      style={{
        width: OG_CARD_WIDTH,
        height: OG_CARD_HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(165deg, #130F15 0%, #1D161E 100%)',
        borderTop: '6px solid #E83E8C',
        color: '#F8F1F5',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          fontSize: 24,
          letterSpacing: 4,
          textTransform: 'uppercase',
          color: '#E83E8C',
        }}
      >
        GitHub Wrapped
      </div>
      <div
        style={{
          display: 'flex',
          marginTop: 24,
          fontSize: computeUsernameFontSize(username),
          fontWeight: 700,
          maxWidth: USERNAME_MAX_WIDTH,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {`@${username}`}
      </div>
      <div
        style={{
          display: 'flex',
          marginTop: 20,
          fontSize: 26,
          color: '#C4B5C2',
        }}
      >
        hasn&apos;t been wrapped yet
      </div>
    </div>
  );
}

/*
 * ---------------------------------------------------------------------
 * INTEGRATION NOTE — not applied, since app/api/card/[username]/route.ts
 * isn't available to edit directly. To wire this up, replace the bare
 * 404 branch with an ImageResponse over buildFallbackCard():
 *
 *   import { ImageResponse } from 'next/og';
 *   import { buildFallbackCard, OG_CARD_WIDTH, OG_CARD_HEIGHT } from '@/lib/og/fallback-card';
 *
 *   export const runtime = 'edge'; // if not already set — next/og requires it
 *
 *   export async function GET(request: Request, { params }: { params: { username: string } }) {
 *     const cached = await getCachedCard(params.username); // existing lookup
 *
 *     if (!cached) {
 *       return new ImageResponse(buildFallbackCard({ username: params.username }), {
 *         width: OG_CARD_WIDTH,
 *         height: OG_CARD_HEIGHT,
 *         // Short cache, deliberately shorter than whatever a real,
 *         // already-generated card uses: once someone actually
 *         // generates this user's wrapped, the fallback shouldn't keep
 *         // serving from a CDN/browser cache for the same URL.
 *         headers: { 'Cache-Control': 'public, max-age=300' },
 *       });
 *     }
 *
 *     // ...existing cached-card response...
 *   }
 *
 * Font note: if the real cards register a custom font with `ImageResponse`
 * (`fonts: [...]`), the fallback above deliberately doesn't require
 * one — it renders fine on `next/og`'s built-in default — but pass the
 * same `fonts` array here too if brand consistency (exact typeface
 * match with real cards) matters more than keeping this dependency-free.
 * ---------------------------------------------------------------------
 */
