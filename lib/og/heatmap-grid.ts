/**
 * Pure, framework-agnostic logic behind the mini heatmap graphic
 * (#n27b40): regroups the flat `{date, count}[]` shape from
 * `lib/github/heatmap-formatter.ts` back into a week/weekday grid, and
 * buckets counts into a small number of intensity levels the way
 * GitHub's own contribution graph does.
 *
 * Kept separate from the JSX in `components/MiniHeatmapGraphic.tsx` so
 * the grouping/bucketing math is directly unit-testable without
 * touching Satori.
 */

import type { HeatmapDay } from '@/lib/github/heatmap-formatter';

/** Sunday-start week of exactly 7 slots; a slot is `null` where there's no data (grid padding at either edge). */
export type HeatmapWeek = Array<HeatmapDay | null>;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseUTCDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/**
 * Groups a sorted, flat list of days into Sunday-start weeks, padding
 * the first and last week with `null` so every week is exactly 7 long
 * (Sun..Sat) and grid rows stay aligned regardless of what weekday the
 * data happens to start/end on.
 */
export function groupIntoWeeks(days: HeatmapDay[]): HeatmapWeek[] {
  if (days.length === 0) return [];

  const first = parseUTCDate(days[0].date);
  const startPad = first.getUTCDay(); // 0 = Sunday
  const gridStart = new Date(first.getTime() - startPad * MS_PER_DAY);

  const byDate = new Map(days.map((d) => [d.date, d]));
  const last = parseUTCDate(days[days.length - 1].date);
  const totalDays = Math.round((last.getTime() - gridStart.getTime()) / MS_PER_DAY) + 1;
  const totalSlots = Math.ceil(totalDays / 7) * 7;

  const weeks: HeatmapWeek[] = [];
  for (let w = 0; w < totalSlots / 7; w++) {
    const week: HeatmapWeek = [];
    for (let d = 0; d < 7; d++) {
      const slotDate = new Date(gridStart.getTime() + (w * 7 + d) * MS_PER_DAY);
      const iso = slotDate.toISOString().slice(0, 10);
      week.push(byDate.get(iso) ?? null);
    }
    weeks.push(week);
  }
  return weeks;
}

/**
 * Takes just the most recent `maxWeeks` weeks — the "mini" graphic is
 * meant to be a glance-able strip, not the full year, so it stays
 * legible at share-card size.
 */
export function takeRecentWeeks(weeks: HeatmapWeek[], maxWeeks: number): HeatmapWeek[] {
  if (maxWeeks <= 0) return [];
  return weeks.slice(Math.max(0, weeks.length - maxWeeks));
}

/** Number of discrete shades the mini heatmap uses, matching GitHub's classic 5-level graph (0 = no activity, 4 = busiest). */
export const INTENSITY_LEVELS = 4;

/**
 * Buckets a single day's count into a 0..INTENSITY_LEVELS level relative
 * to the max count seen across the rendered range. A count of 0 is
 * always level 0; everything else is spread evenly across the
 * remaining levels so one outlier day doesn't wash out the rest of the
 * grid to a single dim shade.
 */
export function intensityLevel(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 0;
  const ratio = count / maxCount;
  const level = Math.ceil(ratio * INTENSITY_LEVELS);
  return Math.max(1, Math.min(INTENSITY_LEVELS, level));
}

/** Highest count across a set of weeks, ignoring padding slots — the denominator `intensityLevel` scales against. */
export function maxCountInWeeks(weeks: HeatmapWeek[]): number {
  let max = 0;
  for (const week of weeks) {
    for (const day of week) {
      if (day && day.count > max) max = day.count;
    }
  }
  return max;
}
