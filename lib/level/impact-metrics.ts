/**
 * Derived "open-source impact" stats layered on top of the raw star/fork/PR
 * counts already in `WrappedSnapshot.social` (#h10). Deliberately a small,
 * dependency-free pure function living alongside `lib/level/score.ts` rather
 * than inline in `assemble-snapshot.ts`, so it's unit-testable without
 * mocking any of the GitHub queries.
 *
 * #h22 RESEARCH NOTE — can `merged/opened` exceed 100%? Yes, and it's not
 * an edge case: `pullRequestsOpened`/`pullRequestsMerged` come from
 * `getSocialActivity` (`lib/github/queries/social-activity.ts`, not part of
 * this changeset, so this isn't a claim about that file's exact query —
 * but the field shape implies the standard pattern), which almost
 * certainly derives from two independently year-scoped searches — the
 * GitHub-search equivalent of `is:pr created:{year}` for "opened" and
 * `is:pr merged:{year}` for "merged" — rather than one cohort of PRs
 * tracked from open to close. Those are two overlapping-but-different
 * populations: a PR opened in December of the *previous* year and merged
 * in January of `year` counts toward `merged` for `year` but never toward
 * `opened` for `year`. Any prolific merger with year-boundary carryover
 * PRs will show `merged > opened` some years — this is expected behavior
 * of the metric, not corrupted data.
 *
 * Same-year-scoping the counts (only counting PRs both opened AND merged
 * within `year`) would be the "real" fix, but that requires changing the
 * underlying query in `social-activity.ts`, which isn't available to edit
 * here. So this clamps the *displayed* rate at 100% instead — the honest
 * fix available at this layer — and flags `prMergeRateCapped` so calling
 * UI can add a caption/tooltip rather than silently lying about the math.
 */

export interface ImpactMetricsInput {
  totalStars: number;
  totalRepos: number;
  pullRequestsOpened: number;
  pullRequestsMerged: number;
}

export interface ImpactMetrics {
  /**
   * `totalStars / totalRepos`, rounded to one decimal place.
   * `null` when `totalRepos` is 0 — there's no denominator, so this is
   * "not applicable", not "0 stars/repo".
   */
  starsPerRepo: number | null;
  /**
   * `pullRequestsMerged / pullRequestsOpened` as a whole-number percent,
   * clamped to `[0, 100]` for display (see module doc comment — the raw
   * ratio can exceed 100% because "opened" and "merged" are independently
   * year-scoped counts, not the same cohort of PRs). `null` when no PRs
   * have been opened — an account with 0 opened PRs has no merge rate,
   * not a 0% one.
   */
  prMergeRate: number | null;
  /**
   * True when the raw `merged/opened` ratio exceeded 100% and `prMergeRate`
   * was capped to display it. Pass to `formatPrMergeRateCaption` for
   * copy-ready caveat text — never show a bare "100%" without it when
   * this is true, or the capping silently hides real data.
   */
  prMergeRateCapped: boolean;
}

export function computeImpactMetrics({
  totalStars,
  totalRepos,
  pullRequestsOpened,
  pullRequestsMerged,
}: ImpactMetricsInput): ImpactMetrics {
  const starsPerRepo = totalRepos > 0 ? Math.round((totalStars / totalRepos) * 10) / 10 : null;

  let prMergeRate: number | null = null;
  let prMergeRateCapped = false;

  if (pullRequestsOpened > 0) {
    const rawRate = Math.round((pullRequestsMerged / pullRequestsOpened) * 100);
    prMergeRateCapped = rawRate > 100;
    prMergeRate = Math.min(rawRate, 100);
  }

  return { starsPerRepo, prMergeRate, prMergeRateCapped };
}

/**
 * Copy-ready denominator caveat for the "stars per repo" stat — e.g.
 * "stars per repo, across 12 repos" rather than a bare "stars per repo"
 * that reads like an average over only the starred ones. Same honesty bar
 * as the "most-active" naming caveat on the weekday/monthly slides (#h13):
 * name the denominator explicitly so the stat can't be misread.
 */
export function formatStarsPerRepoCaption(totalRepos: number): string {
  return `stars per repo, across ${totalRepos.toLocaleString()} ${totalRepos === 1 ? 'repo' : 'repos'}`;
}

/**
 * Copy-ready caveat for a capped PR merge rate (#h22) — `null` when the
 * rate wasn't capped, so callers can conditionally render a caption/tooltip
 * only when there's something to explain, e.g.:
 *
 *   {formatPrMergeRateCaption(capped) && <Tooltip text={formatPrMergeRateCaption(capped)} />}
 */
export function formatPrMergeRateCaption(prMergeRateCapped: boolean): string | null {
  if (!prMergeRateCapped) return null;
  return 'Capped at 100% — includes PRs opened before this year and merged during it.';
}
