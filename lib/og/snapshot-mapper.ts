import type { HeatmapDay } from '@/lib/github/heatmap-formatter';
import { TIER_STYLES, tierFromScore, type DeveloperTier } from '@/lib/og/tier-styles';
import type { ShareCardData } from '@/lib/og/types';

/**
 * The slice of a wrapped snapshot (docs §4) the share card cares about.
 * Deliberately a subset with everything but `username` optional — a
 * fresh/thin account should still produce a valid (if sparser) card
 * rather than fail to render.
 */
export interface WrappedSnapshotLike {
  username: string;
  avatarUrl?: string;
  year?: number;
  /** ISO 8601 generation timestamp, when present — used as the `/api/card` route's ETag so a re-generated snapshot busts stale caches instead of a time-based expiry alone. */
  generatedAt?: string;
  level?: { tier?: string; score?: number };
  streak?: { longest?: number; current?: number };
  languages?: { favorite?: string | null; breakdown?: Record<string, number> };
  social?: { stars?: number };
  /** Total repos for the year — feeds the share card's "Repos created" stat chip (see `buildStats` in ShareCard.tsx). */
  totalRepos?: number;
  totalContributions?: number;
  growth?: { contributions?: { deltaPercent?: number | null } };
  heatmap?: HeatmapDay[];
  personality?: string;
  /** Mirrors `WrappedSnapshot['activityPattern']` — only `weekdayBreakdown` is used here, feeding the share card's weekly-rhythm bar chart. */
  activityPattern?: {
    weekdayBreakdown?: Array<{ day: string; totalContributions: number }>;
  };
}

const FALLBACK_PERSONALITY =
  'Still writing this developer’s story — check back after more commits.';

function isDeveloperTier(value: unknown): value is DeveloperTier {
  return typeof value === 'string' && TIER_STYLES.some((t) => t.tier === value);
}

/** Top N languages from a breakdown map, as sorted `{name, percent}` pairs — the share card's language bar (see `LanguageBar` in ShareCard.tsx) has room for 3 without crowding. */
const MAX_SHARE_CARD_LANGUAGES = 3;

function toLanguageBreakdown(
  breakdown: Record<string, number> | undefined,
): ShareCardData['languageBreakdown'] {
  if (!breakdown) return undefined;
  const entries = Object.entries(breakdown)
    .filter(([, percent]) => typeof percent === 'number' && percent > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_SHARE_CARD_LANGUAGES)
    .map(([name, percent]) => ({ name, percent: Math.round(percent) }));
  return entries.length > 0 ? entries : undefined;
}

/** Drops all-zero weekday breakdowns, same "nothing to show" convention as `toLanguageBreakdown`. */
function toWeekdayBreakdown(
  breakdown: Array<{ day: string; totalContributions: number }> | undefined,
): ShareCardData['weekdayBreakdown'] {
  if (!breakdown || breakdown.length === 0) return undefined;
  const hasActivity = breakdown.some((d) => d.totalContributions > 0);
  return hasActivity ? breakdown : undefined;
}

export function toShareCardData(snapshot: WrappedSnapshotLike): ShareCardData {
  const score = snapshot.level?.score ?? 0;
  const tier = isDeveloperTier(snapshot.level?.tier) ? snapshot.level.tier : tierFromScore(score);
  const personality = snapshot.personality?.trim();

  return {
    username: snapshot.username,
    avatarUrl: snapshot.avatarUrl,
    year: snapshot.year,
    tier,
    score,
    topLanguage: snapshot.languages?.favorite ?? undefined,
    longestStreak: snapshot.streak?.longest,
    starsEarned: snapshot.social?.stars,
    reposCreated: snapshot.totalRepos,
    totalContributions: snapshot.totalContributions,
    growthPercent: snapshot.growth?.contributions?.deltaPercent ?? undefined,
    languageBreakdown: toLanguageBreakdown(snapshot.languages?.breakdown),
    weekdayBreakdown: toWeekdayBreakdown(snapshot.activityPattern?.weekdayBreakdown),
    personality: personality && personality.length > 0 ? personality : FALLBACK_PERSONALITY,
    heatmap: snapshot.heatmap ?? [],
  };
}
