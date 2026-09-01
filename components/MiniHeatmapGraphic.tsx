/**
 * Renders the "mini heatmap" (#n27b40) as an actual <svg> grid of
 * <rect> cells — Satori supports this basic set of SVG primitives
 * natively, so this is real vector output baked into the share-card
 * PNG, not a screenshot of the story-view heatmap component.
 */

import {
  groupIntoWeeks,
  takeRecentWeeks,
  maxCountInWeeks,
  intensityLevel,
  INTENSITY_LEVELS,
  type HeatmapWeek,
} from '@/lib/og/heatmap-grid';
import type { HeatmapDay } from '@/lib/github/heatmap-formatter';

export interface MiniHeatmapGraphicProps {
  days: HeatmapDay[];
  /** How many of the most recent weeks to show — keeps the strip legible at card size. */
  maxWeeks?: number;
  /** Accent color for the busiest cells (typically the tier accent). */
  accent: string;
  cellSize?: number;
  cellGap?: number;
}

/** Opacity applied to the tier accent at each intensity level; level 0 uses a flat track color instead. */
const LEVEL_OPACITY = [0.28, 0.52, 0.76, 1];

const TRACK_COLOR = 'rgba(255, 255, 255, 0.08)';

function cellFill(level: number, accent: string): string {
  if (level <= 0) return TRACK_COLOR;
  const opacity = LEVEL_OPACITY[Math.min(level, LEVEL_OPACITY.length) - 1];
  return hexToRgba(accent, opacity);
}

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function MiniHeatmapGraphic({
  days,
  // A "Wrapped" card recaps the whole year, not just whatever the last
  // ~4.5 months happened to look like — 52 weeks covers a full year so
  // a quiet recent stretch doesn't make an otherwise-active account look
  // empty on the card (see #share-card-empty-heatmap).
  maxWeeks = 52,
  accent,
  cellSize = 7,
  cellGap = 2,
}: MiniHeatmapGraphicProps) {
  const allWeeks = groupIntoWeeks(days);
  const weeks: HeatmapWeek[] = takeRecentWeeks(allWeeks, maxWeeks);
  const max = maxCountInWeeks(weeks);

  const stride = cellSize + cellGap;
  const width = Math.max(weeks.length * stride - cellGap, 0);
  const height = 7 * stride - cellGap;

  if (weeks.length === 0 || width === 0) {
    // Nothing to draw (brand-new account with no contribution data yet) —
    // render an empty, correctly-sized svg rather than a broken/zero-size one.
    return <svg width={cellSize} height={height} viewBox={`0 0 ${cellSize} ${height}`} />;
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {weeks.map((week, weekIndex) =>
        week.map((day, dayIndex) => {
          const level = day ? intensityLevel(day.count, max) : 0;
          return (
            <rect
              key={`${weekIndex}-${dayIndex}`}
              x={weekIndex * stride}
              y={dayIndex * stride}
              width={cellSize}
              height={cellSize}
              rx={2}
              fill={cellFill(level, accent)}
            />
          );
        }),
      )}
    </svg>
  );
}

/** Exposed for tests/tuning — the discrete opacity steps a cell can render at. */
export const MINI_HEATMAP_LEVEL_OPACITY = LEVEL_OPACITY;
export { INTENSITY_LEVELS };
