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
 * `count`, drops anything with a missing/invalid date, drops anything
 * dated after today, and returns the result sorted ascending by date
 * (oldest first — the order a heatmap renders left-to-right).
 *
 * The "after today" filter matters because `contributionsCollection`
 * is queried for the whole calendar year (Jan 1 – Dec 31) even while
 * that year is still in progress — GitHub returns real, valid
 * zero-count entries for every not-yet-happened day through Dec 31.
 * Left in, those trailing zero days silently break two things that
 * read from the *end* of this array: `takeRecentWeeks` (in
 * lib/og/heatmap-grid.ts) would show a flat, empty "recent activity"
 * strip instead of the actual most recent weeks, and current-streak
 * calculation (`calculateStreaks` in
 * lib/github/queries/contribution-calendar.ts, which walks backward
 * from the last entry) would always see a future zero-count day first
 * and report a current streak of 0 no matter how active the user
 * actually is right now.
 */
export function formatHeatmap(weeks: ContributionWeekInput[]): HeatmapDay[] {
  const todayISO = new Date().toISOString().slice(0, 10);
  return weeks
    .flatMap((week) => week.contributionDays)
    .filter((day): day is ContributionDayInput => Boolean(day?.date))
    .filter((day) => day.date <= todayISO)
    .map((day) => ({ date: day.date, count: day.contributionCount ?? 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
