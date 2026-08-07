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
  personality: string;
  heatmap: HeatmapDay[];
}

export type ShareCardVariant = 'landscape' | 'square';

export const SHARE_CARD_DIMENSIONS: Record<ShareCardVariant, { width: number; height: number }> = {
  landscape: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
};
