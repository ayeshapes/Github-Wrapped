/**
 * Transforms GitHub's `contributionCalendar.weeks` shape (an array of
 * weeks, each holding 7 contribution days) into the flat, sorted
 * `{date, count}[]` array the frontend heatmap component consumes.
 *
 * Kept as its own module (rather than inlined where the GraphQL query
 * runs) so the frontend contract has one canonical implementation,
 * independently testable and reusable if a heatmap ever needs to be
 * built from a different source (e.g. a cached snapshot already in our
 * own DB shape, not a fresh GraphQL response).
 */

export interface HeatmapDay {
  date: string;
  count: number;
}

interface ContributionDayInput {
  date: string;
  contributionCount: number;
}

interface ContributionWeekInput {
  contributionDays: ContributionDayInput[];
}

/**
 * Flattens weeks → days, renames `contributionCount` to the frontend's
 * `count`, drops anything with a missing/invalid date, and returns the
 * result sorted ascending by date (oldest first — the order a heatmap
 * renders left-to-right).
 */
export function formatHeatmap(weeks: ContributionWeekInput[]): HeatmapDay[] {
  return weeks
    .flatMap((week) => week.contributionDays)
    .filter((day): day is ContributionDayInput => Boolean(day?.date))
    .map((day) => ({ date: day.date, count: day.contributionCount ?? 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
