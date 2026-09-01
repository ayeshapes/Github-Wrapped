/**
 * Developer-level tier metadata — the score ranges match docs §12
 * exactly. This is the single source of truth for tier *presentation*
 * (label + accent color), used by the share-card renderer so each tier
 * reads as a distinct, deliberate color rather than one generic accent
 * recolored per user.
 */

export type DeveloperTier = 'Rookie' | 'Builder' | 'Architect' | 'Open Source Wizard';

export interface TierStyle {
  tier: DeveloperTier;
  /** Inclusive score range, per docs §12. */
  minScore: number;
  maxScore: number;
  /** Primary accent used for the level badge, stat highlights, and heatmap "on" cells. */
  accent: string;
  /** Soft glow/background wash behind the accent, for the badge chip and heatmap glow. */
  accentSoft: string;
  description: string;
}

export const TIER_STYLES: TierStyle[] = [
  {
    tier: 'Rookie',
    minScore: 0,
    maxScore: 20,
    accent: '#6E8CFF',
    accentSoft: 'rgba(110, 140, 255, 0.16)',
    description: 'Just getting started, low commit volume',
  },
  {
    tier: 'Builder',
    minScore: 21,
    maxScore: 45,
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    description: 'Consistent contributor, growing repo count',
  },
  {
    tier: 'Architect',
    minScore: 46,
    maxScore: 75,
    accent: '#F5A623',
    accentSoft: 'rgba(245, 166, 35, 0.18)',
    description: 'High activity, strong PR/star engagement',
  },
  {
    tier: 'Open Source Wizard',
    minScore: 76,
    maxScore: 100,
    accent: '#E879F9',
    accentSoft: 'rgba(232, 121, 249, 0.18)',
    description: 'Top-percentile activity, broad community impact',
  },
];

/** Looks up style metadata for a known tier label. Falls back to Rookie styling if given an unknown string. */
export function getTierStyle(tier: DeveloperTier | string): TierStyle {
  return TIER_STYLES.find((t) => t.tier === tier) ?? TIER_STYLES[0];
}

/** Derives the tier from a 0–100 score, per the ranges in docs §12. */
export function tierFromScore(score: number): DeveloperTier {
  const clamped = Math.max(0, Math.min(100, score));
  const match = TIER_STYLES.find((t) => clamped >= t.minScore && clamped <= t.maxScore);
  return (match ?? TIER_STYLES[TIER_STYLES.length - 1]).tier;
}
