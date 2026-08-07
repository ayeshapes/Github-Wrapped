/**
 * Developer Level score computation (#w14a92).
 *
 * `tierFromScore()` in lib/og/tier-styles.ts has had a home for a
 * 0–100 score ever since the tier ranges were pinned to docs §12 — but
 * nothing in the codebase actually produced that score. This module is
 * the missing piece: it turns already-fetched GitHub stats into the
 * 0–100 score docs §6 describes ("weighted score from commits, stars,
 * repo count, PR count").
 *
 * Inputs deliberately mirror the shapes the existing query modules
 * already return (`ContributionCalendarStats.totalContributions`,
 * `RepoLanguageStats.totalRepos`/`totalStars`), so this can be called
 * with data already being fetched elsewhere — no new API calls. Note
 * that GitHub's contribution calendar is a proxy for "commits": it
 * aggregates commits, PR reviews, issues, and PRs into one daily count
 * (see the comment in lib/github/queries/contribution-calendar.ts),
 * not commits alone, but it's the only volume signal available without
 * walking per-repo commit history — which docs §9 already ruled out as
 * too expensive for v1.
 *
 * `pullRequestsMerged` is optional and defaults to contributing 0: no
 * query in this repo fetches PR counts yet. Once one exists, passing it
 * in immediately starts affecting the score — nothing else has to change.
 *
 * Note on docs vs. reality: docs §4's example snapshot payload shows
 * `"score": 742`, and scripts/seed.ts's sample data echoes that same
 * `742`. Neither fits the 0–100 range docs §12 defines, which is what
 * `tierFromScore()` and its test suite (__tests__/tier-styles.test.ts)
 * already assume. This module targets the tested 0–100 contract, since
 * that's what's actually wired up; the `742` examples look like a
 * stale placeholder from before a scoring model existed.
 */

import { tierFromScore, type DeveloperTier } from '@/lib/og/tier-styles';

export interface DeveloperLevelInput {
  /** Contribution-calendar total for the window — see the module note above on why this is a "commits" proxy, not an exact commit count. */
  totalContributions: number;
  totalRepos: number;
  totalStars: number;
  /** Optional until a PR-count query exists. Missing/undefined contributes 0. */
  pullRequestsMerged?: number;
}

export interface DeveloperLevelResult {
  /** 0–100, per docs §12. */
  score: number;
  tier: DeveloperTier;
}

/**
 * Points available per factor. The four caps sum to 100 so a perfect
 * showing across every factor lands exactly at the top of the
 * "Open Source Wizard" range in docs §12 — not over it.
 */
const WEIGHTS = {
  contributions: 40,
  repos: 20,
  stars: 25,
  pullRequests: 15,
} as const;

// "Full marks" thresholds per factor — picked so a genuinely active
// contributor maxes out each bucket, not so a single lucky data point
// (one commit, one viral repo) does.
const CONTRIBUTIONS_FOR_FULL_MARKS = 1500; // ~4/day average across a year
const REPOS_FOR_FULL_MARKS = 30;
const STARS_FOR_FULL_MARKS = 2000; // log-scaled — see scoreStars
const PULL_REQUESTS_FOR_FULL_MARKS = 100;

/** Scales linearly from 0 up to `weight` as `value` approaches `fullMarksAt`, then caps. */
function linearScore(value: number, fullMarksAt: number, weight: number): number {
  if (value <= 0) return 0;
  return Math.min(weight, (value / fullMarksAt) * weight);
}

/**
 * Stars are log-scaled rather than linear: one repo going viral
 * (thousands of stars overnight) shouldn't alone max out the score the
 * way sustained activity should. log10(stars + 1) grows slowly, so it
 * takes an order-of-magnitude jump in stars to meaningfully move the
 * needle rather than a single extra star.
 */
function scoreStars(stars: number, weight: number): number {
  if (stars <= 0) return 0;
  const ratio = Math.log10(stars + 1) / Math.log10(STARS_FOR_FULL_MARKS + 1);
  return Math.min(weight, ratio * weight);
}

/**
 * Computes a 0–100 developer-level score from aggregated GitHub stats
 * and looks up the corresponding tier via `tierFromScore()` (docs §12).
 *
 * Pure and synchronous — takes stats that have already been fetched,
 * makes no network calls itself. Negative or missing inputs are
 * treated as 0 rather than thrown on, so a thin/fresh account still
 * gets a valid (low, "Rookie") result instead of an error.
 */
export function computeDeveloperLevel(input: DeveloperLevelInput): DeveloperLevelResult {
  const contributionsScore = linearScore(
    Math.max(0, input.totalContributions),
    CONTRIBUTIONS_FOR_FULL_MARKS,
    WEIGHTS.contributions,
  );
  const reposScore = linearScore(
    Math.max(0, input.totalRepos),
    REPOS_FOR_FULL_MARKS,
    WEIGHTS.repos,
  );
  const starsScore = scoreStars(Math.max(0, input.totalStars), WEIGHTS.stars);
  const pullRequestsScore = linearScore(
    Math.max(0, input.pullRequestsMerged ?? 0),
    PULL_REQUESTS_FOR_FULL_MARKS,
    WEIGHTS.pullRequests,
  );

  const raw = contributionsScore + reposScore + starsScore + pullRequestsScore;
  const score = Math.round(Math.max(0, Math.min(100, raw)));

  return { score, tier: tierFromScore(score) };
}
