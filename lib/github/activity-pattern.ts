/**
 * Activity-pattern stats derived from the day-level contribution
 * heatmap (#x88d61). Nothing computed these before — `fun-facts-
 * generator.ts` only ever accepted `mostProductiveDay`/`peakHourLabel`
 * as pre-computed optional inputs, with no source feeding them.
 *
 * ── Most productive day ──────────────────────────────────────────────
 * Computed here by bucketing the existing `{date, count}[]` heatmap
 * (see lib/github/heatmap-formatter.ts) by weekday.
 *
 * Weekday is derived from `date` rather than requesting GitHub's own
 * `weekday` field on `contributionCalendar.contributionDays`. Either
 * was a reasonable option; deriving wins here because it keeps
 * `HeatmapDay`'s `{date, count}` shape — and every existing consumer
 * and test that depends on it (formatHeatmap, groupIntoWeeks,
 * MiniHeatmapGraphic, …) — completely untouched, instead of threading
 * a new field through the GraphQL query, its response type, and the
 * formatter just to get a value that's a pure function of `date`.
 *
 * ── Peak hour ─────────────────────────────────────────────────────────
 * Deliberately NOT computed in v1. GitHub's contribution calendar is
 * day-level only; a real peak coding *hour* needs per-commit
 * timestamps, which means walking every repo's commit history — one
 * (or more) extra API call per repo. Docs §9 already cut exactly this
 * ("Commit-level timestamp crawling... expensive... for a 'fun'
 * stat"), and docs §6 leaves the door open to omit it "if data's too
 * thin." No new data source is introduced here to compute it: the
 * field simply stays absent, and fun-facts-generator's `peak-hour`
 * template won't fire until a real timestamp source exists.
 */

import type { HeatmapDay } from './heatmap-formatter';

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

type WeekdayName = (typeof WEEKDAY_NAMES)[number];

/** Parses a `YYYY-MM-DD` heatmap date as UTC midnight and returns its weekday name. */
function weekdayOf(date: string): WeekdayName {
  return WEEKDAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

export interface WeekdayActivity {
  day: WeekdayName;
  totalContributions: number;
}

/**
 * Sums contribution counts per weekday across the whole heatmap.
 * Always returns all 7 weekdays (zero-filled where there's no
 * activity), sorted descending by total — so "the top day" is just
 * index 0, and anything wanting the full distribution (e.g. a chart)
 * gets that too. Ties keep `WEEKDAY_NAMES` order (Sun..Sat) since
 * `Array.prototype.sort` is stable.
 */
export function bucketByWeekday(heatmap: HeatmapDay[]): WeekdayActivity[] {
  const totals = new Map<WeekdayName, number>(WEEKDAY_NAMES.map((day) => [day, 0]));

  for (const entry of heatmap) {
    const weekday = weekdayOf(entry.date);
    totals.set(weekday, (totals.get(weekday) ?? 0) + entry.count);
  }

  return WEEKDAY_NAMES.map((day) => ({ day, totalContributions: totals.get(day) ?? 0 })).sort(
    (a, b) => b.totalContributions - a.totalContributions,
  );
}

/**
 * The single most productive weekday by total contributions. Returns
 * `null` for an empty heatmap or an all-zero one — a tie at zero isn't
 * a meaningful "most productive day," so this omits the fact rather
 * than asserting a low-confidence one (matches fun-facts-generator's
 * existing pattern of skipping templates whose inputs aren't present).
 */
export function getMostProductiveDay(heatmap: HeatmapDay[]): WeekdayName | null {
  if (heatmap.length === 0) return null;
  const [top] = bucketByWeekday(heatmap);
  return top.totalContributions > 0 ? top.day : null;
}
