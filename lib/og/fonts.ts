/**
 * Loads the font files the share-card template needs as raw bytes.
 *
 * Satori (which powers `ImageResponse`) doesn't read `@font-face`/CSS —
 * it needs the actual font binary up front, passed via the `fonts`
 * option. Google Fonts doesn't publish stable direct file URLs, so the
 * documented approach (and the one used here) is: request the font's
 * CSS from the `css2` endpoint, then follow the `src: url(...)` it
 * contains to fetch the real file.
 *
 * Cached at module scope so a warm edge invocation reuses the same
 * bytes instead of re-fetching Google Fonts on every share-card
 * request — same pattern as the pooled connections in `lib/db.ts`.
 */

/** Matches Satori's `Weight` union (`next/dist/compiled/@vercel/og`) — kept local so this module has no direct import from Next's compiled internals. */
type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;

export interface LoadedFont {
  name: string;
  data: ArrayBuffer;
  weight: FontWeight;
  style: 'normal';
}

interface FontSpec {
  family: string;
  weight: FontWeight;
}

/** The three faces the template uses: a display face for the headline/badge, a mono face for stat numbers, and a body face for the personality quote. */
const FONT_SPECS: FontSpec[] = [
  { family: 'Space Grotesk', weight: 700 },
  { family: 'JetBrains Mono', weight: 600 },
  { family: 'Inter', weight: 400 },
];

let cachedFonts: LoadedFont[] | null = null;
let inFlight: Promise<LoadedFont[]> | null = null;

async function fetchFontFile(spec: FontSpec): Promise<ArrayBuffer> {
  const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
    spec.family,
  )}:wght@${spec.weight}&display=swap`;

  const css = await (await fetch(cssUrl)).text();
  const match = css.match(/src: url\(([^)]+)\) format\('(?:truetype|opentype|woff2?)'\)/);

  if (!match) {
    throw new Error(`Could not find a font file URL for ${spec.family} ${spec.weight}`);
  }

  const fileResponse = await fetch(match[1]);
  if (!fileResponse.ok) {
    throw new Error(`Failed to download font file for ${spec.family} ${spec.weight}`);
  }

  return fileResponse.arrayBuffer();
}

/**
 * Returns the loaded font set for `ImageResponse`'s `fonts` option.
 * On any failure (offline dev environment, Google Fonts hiccup, etc.)
 * this resolves to an empty array rather than throwing — `ImageResponse`
 * falls back to its bundled default font, so a font-loading failure
 * degrades the card's typography instead of breaking image generation.
 */
export async function loadShareCardFonts(): Promise<LoadedFont[]> {
  if (cachedFonts) return cachedFonts;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const loaded = await Promise.all(
        FONT_SPECS.map(async (spec) => ({
          name: spec.family,
          data: await fetchFontFile(spec),
          weight: spec.weight,
          style: 'normal' as const,
        })),
      );
      cachedFonts = loaded;
      return loaded;
    } catch {
      cachedFonts = [];
      return [];
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

/** Exposed for tests only — clears the module-scope cache between test cases. */
export function __resetFontCacheForTests(): void {
  cachedFonts = null;
  inFlight = null;
}
