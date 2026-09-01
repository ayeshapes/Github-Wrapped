/**
 * "Compared to yourself" year-over-year comparisons — pure math over two
 * already-fetched numbers, no GitHub calls of its own.
 */

export interface YearOverYearStat {
  current: number;
  previous: number;
  deltaAbsolute: number;
  /**
   * Percent change vs. last year, one decimal place. `null` when last
   * year's value was 0 — "up 400%" from a baseline of zero is a
   * div-by-zero dressed up as a stat, not a real percentage.
   */
  deltaPercent: number | null;
}

export function computeYearOverYear(current: number, previous: number): YearOverYearStat {
  const deltaAbsolute = current - previous;
  const deltaPercent = previous > 0 ? Math.round((deltaAbsolute / previous) * 1000) / 10 : null;
  return { current, previous, deltaAbsolute, deltaPercent };
}
