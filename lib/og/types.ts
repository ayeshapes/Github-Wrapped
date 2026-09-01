import type { HeatmapDay } from '@/lib/github/heatmap-formatter';
import type { DeveloperTier } from '@/lib/og/tier-styles';

/**
 * The subset of a wrapped snapshot the share card needs to render.
 * Intentionally just display data — same "aggregated stats only, no
 * PII" spirit as the personality prompt in lib/claude.ts.
 */
export interface ShareCardData {
  username: string;
  avatarUrl?: string;
  tier: DeveloperTier;
  score: number;
  topLanguage?: string;
  longestStreak?: number;
  starsEarned?: number;
  reposCreated?: number;
  totalContributions?: number;
  /** Year-over-year contribution change, whole-percent (e.g. 18 for "+18%"), or omitted when there's no prior-year baseline to compare against. */
  growthPercent?: number | null;
  /** Top languages by share of bytes, descending, already rounded to whole percents — feeds the card's language bar. Omitted (not an empty array) when there's nothing to show. */
  languageBreakdown?: Array<{ name: string; percent: number }>;
  /** Full 7-weekday contribution distribution, Sun–Sat, mirroring the "when you code" slide's bar chart. Omitted (not an empty array) when there's nothing to show. */
  weekdayBreakdown?: Array<{ day: string; totalContributions: number }>;
  personality: string;
  heatmap: HeatmapDay[];
  /** The wrapped year this card summarizes, e.g. 2026. Drives the heatmap strip's label — falls back to "ACTIVITY" when omitted. */
  year?: number;
}

export type ShareCardVariant = 'landscape' | 'square';

export const SHARE_CARD_DIMENSIONS: Record<ShareCardVariant, { width: number; height: number }> = {
  landscape: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
};
