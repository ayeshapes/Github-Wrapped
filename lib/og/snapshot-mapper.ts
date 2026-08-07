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
  level?: { tier?: string; score?: number };
  streak?: { longest?: number; current?: number };
  languages?: { favorite?: string | null };
  social?: { stars?: number };
  heatmap?: HeatmapDay[];
  personality?: string;
}

const FALLBACK_PERSONALITY =
  'Still writing this developer’s story — check back after more commits.';

function isDeveloperTier(value: unknown): value is DeveloperTier {
  return typeof value === 'string' && TIER_STYLES.some((t) => t.tier === value);
}

export function toShareCardData(snapshot: WrappedSnapshotLike): ShareCardData {
  const score = snapshot.level?.score ?? 0;
  const tier = isDeveloperTier(snapshot.level?.tier) ? snapshot.level.tier : tierFromScore(score);
  const personality = snapshot.personality?.trim();

  return {
    username: snapshot.username,
    avatarUrl: snapshot.avatarUrl,
    tier,
    score,
    topLanguage: snapshot.languages?.favorite ?? undefined,
    longestStreak: snapshot.streak?.longest,
    starsEarned: snapshot.social?.stars,
    personality: personality && personality.length > 0 ? personality : FALLBACK_PERSONALITY,
    heatmap: snapshot.heatmap ?? [],
  };
}
