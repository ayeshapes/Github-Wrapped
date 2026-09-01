/**
 * Assembles one full "wrapped" snapshot for a username (#y45f07):
 * repo/language stats + contribution calendar + language evolution +
 * framework detection, run through the developer-level scorer (#w14a92)
 * and the most-productive-day calculator (#x88d61), rounded out with
 * rule-based fun facts and a Claude-written personality line.
 *
 * Deliberately a plain async function, not a route handler: this is
 * the "Stats Engine (in-process)" + "Claude API" boxes from docs §2 —
 * pure orchestration over already-existing modules, independently
 * testable and reusable if it's ever called from somewhere other than
 * `POST /api/wrapped` (a cron job, a CLI, etc).
 *
 * Everything here is a single request/response cycle per docs §1.2 —
 * no queue, no job status to poll. Callers own caching (see
 * app/api/wrapped/route.ts, which checks `lib/cache.ts` before calling
 * this and writes the result back after).
 */

import type { HeatmapDay } from '@/lib/github/heatmap-formatter';
import { getRepoLanguageStats } from '@/lib/github/queries/repo-languages';
import { getContributionCalendarForYear } from '@/lib/github/queries/contribution-calendar';
import { getLanguageEvolution } from '@/lib/github/queries/language-evolution';
import { getSocialActivity } from '@/lib/github/queries/social-activity';
import { detectFrameworksAcrossRepos } from '@/lib/github/fetch-package-json';
import {
  getMostProductiveDay,
  bucketByWeekday,
  getActiveDayCount,
  getActiveDayPercent,
  bucketByMonth,
  getPeakMonth,
  getQuietestMonth,
  type WeekdayActivity,
  type MonthlyActivity,
} from '@/lib/github/activity-pattern';
import { computeDeveloperLevel } from '@/lib/level/score';
import { computeImpactMetrics } from '@/lib/level/impact-metrics';
import { computeYearOverYear, type YearOverYearStat } from '@/lib/level/year-over-year';
import { classifyReposByAge } from '@/lib/github/repo-classifier';
import { generateAchievements, type Badge } from '@/lib/facts/achievements';
import { generateTimeline, type TimelineMilestone } from '@/lib/facts/milestones';
import { pickHighlight } from '@/lib/facts/highlight';
import { generateFunFacts } from '@/lib/facts/fun-facts-generator';
import { generatePersonality } from '@/lib/claude';
import type { DeveloperTier } from '@/lib/og/tier-styles';

/** How many of a user's most-recently-pushed repos to check for package.json/frameworks — matches docs §5.2's "top ~10". */
const FRAMEWORK_DETECTION_REPO_LIMIT = 10;

/** Up to this many fun facts get included in a snapshot (docs §6's fun-facts row, and fun-facts-generator's own default). */
const MAX_FUN_FACTS = 5;

/** Gregorian leap-year rule — needed for an accurate "one repo every N days" denominator on Feb-29 years. */
function daysInYear(year: number): number {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
}

export interface WrappedSnapshot {
  username: string;
  /** ISO 8601 timestamp of when this snapshot was generated — not cached data being replayed unchanged forever. */
  generatedAt: string;
  year: number;
  level: { tier: DeveloperTier; score: number };
  /** Total public contributions for `year`, straight from `calendarStats.totalContributions`. */
  totalContributions: number;
  /** Total (non-fork, owner) repos, straight from `repoLanguageStats.totalRepos`. */
  totalRepos: number;
  streak: {
    longest: number;
    current: number;
    /** Inclusive date range of the longest streak, or `null` if there was no streak. */
    longestStartDate: string | null;
    longestEndDate: string | null;
  };
  activityPattern: {
    /** Bucketed from the contribution calendar (#x88d61). Peak hour is deliberately not included — see lib/github/activity-pattern.ts. */
    mostProductiveDay: string | null;
    /** Full 7-weekday distribution (same computation `mostProductiveDay` is derived from), for a "when you code" chart. */
    weekdayBreakdown: WeekdayActivity[];
    /** Count of days in the heatmap window with at least one contribution. */
    activeDays: number;
    /** `activeDays / heatmap.length` as a whole-number percent, or `null` for an empty heatmap. */
    activeDayPercent: number | null;
    /** Contributions per calendar month, chronological, for a "year in activity" chart. */
    monthlyBreakdown: MonthlyActivity[];
    peakMonth: MonthlyActivity | null;
    quietestMonth: MonthlyActivity | null;
  };
  languages: {
    favorite: string | null;
    /** Language name → percent of total bytes, descending. */
    breakdown: Record<string, number>;
    evolution: Array<{ year: number; topLanguage: string | null }>;
  };
  /**
   * The single highest-star repo (ties keep whichever comes first in
   * `repoLanguageStats.repos`, which is ordered most-recently-pushed
   * first). `null` only when the account has no public repos at all —
   * a repo with 0 stars is still a valid spotlight.
   */
  topRepo: {
    name: string;
    stars: number;
    forks: number;
    primaryLanguage: string | null;
    /** ISO 8601 timestamp of repo creation (#h14). Feeds the `timeline`'s `top-repo-created` milestone. */
    createdAt: string;
  } | null;
  heatmap: HeatmapDay[];
  social: {
    stars: number;
    forks: number;
    pullRequests: { opened: number; merged: number };
    issues: { opened: number; closed: number };
    /** `stars / totalRepos`, one decimal place, or `null` with 0 repos (#h10). Pair with `totalRepos` in copy — see `formatStarsPerRepoCaption`. */
    starsPerRepo: number | null;
    /**
     * `pullRequests.merged / pullRequests.opened` as a whole-number percent,
     * or `null` with 0 opened PRs (#h10). Clamped to 100 max (#h22) — see
     * the module doc comment on `lib/level/impact-metrics.ts` for why the
     * raw ratio can otherwise exceed 100%. Pair with `prMergeRateCapped`:
     * when true, show `formatPrMergeRateCaption`'s caveat rather than a
     * bare "100%".
     */
    prMergeRate: number | null;
    /** True when `prMergeRate` was capped from a raw ratio over 100% (#h22). */
    prMergeRateCapped: boolean;
  };
  /** Flat, count-ranked list of detected framework names — kept for `funFacts` and any other consumer that just wants "the frameworks", not a ranking. For the ranked bars themselves, use `frameworkCounts`. */
  frameworks: string[];
  /** Framework name → number of (checked) repos it was detected in, descending isn't guaranteed here — sort at render time. Backs the "Your stack" ranked-bars slide (#h9) alongside `languages.breakdown`. */
  frameworkCounts: Record<string, number>;
  /**
   * `daysInYear(year) / totalRepos`, one decimal place, or `null` with 0
   * repos — how often, on average, a new repo went up this year. Surface
   * in the opener or the stats slide; doesn't need its own slide.
   */
  buildingPace: { daysPerRepo: number | null };
  /** Deterministic, rule-based badges (#h12) — only ones actually earned, never a placeholder list. See `lib/facts/achievements.ts`. */
  achievements: Badge[];
  /**
   * New-vs-maintained repo split (#h14/#h25). Populated from
   * `classifyReposByAge(repoLanguageStats.repos, year)`
   * (lib/github/repo-classifier.ts) now that `repo-languages.ts` selects
   * `createdAt` per repo. Always present — an account with no repo
   * activity this year just gets `{ newRepoCount: 0, maintainedRepoCount: 0, ... }`;
   * see `NewVsMaintainedSlide`'s own empty-state handling for that case.
   */
  repoAge: {
    newRepoCount: number;
    maintainedRepoCount: number;
    newRepoNames: string[];
    maintainedRepoNames: string[];
  };
  /**
   * Year-over-year "compared to yourself" comparisons.
   *
   * - `contributions` is always populated — a second, cheap
   *   `getContributionCalendarForYear(username, year - 1)` call, same
   *   pattern as the existing one, no new persistence.
   * - `repos` is optional and still NOT wired up. #h14 landed `createdAt`
   *   per repo, which unblocks it — `countReposCreatedByEndOfYear`
   *   (lib/github/repo-classifier.ts) needs no second query, since it's a
   *   filter over `repoLanguageStats.repos` already fetched for the
   *   *current* wrapped. Out of scope for #h25 (repoAge + timeline only);
   *   left as a follow-up.
   * - `stars` is NOT included and has no populated/pending slot. GitHub's
   *   API doesn't expose *when* a star was added at the repo level without
   *   a separate `stargazers(orderBy: STARRED_AT)` query per repo (costly
   *   across up to `FRAMEWORK_DETECTION_REPO_LIMIT`+ repos), and
   *   `stargazerCount` is a running total with no historical snapshot to
   *   diff against. Getting a real "stars vs. last year" needs a decision
   *   this function can't make on its own: either accept that per-repo
   *   stargazer query cost, or start persisting snapshot history beyond
   *   the current single-snapshot cache (the ticket's "bigger" option).
   *   Left out entirely rather than faked with a `null`-filled stub.
   */
  growth: {
    contributions: YearOverYearStat;
    repos?: YearOverYearStat;
  };
  /**
   * GitHub timeline (milestone narrative) — chronological, dated
   * milestones stitched together from sources that don't currently
   * travel together. Always an array (never `undefined`), but often a
   * short one: `streak`-derived and `topRepo`-derived milestones are
   * wired up with real data (the latter as of #h14/#h25); `accountCreatedAt`
   * and `firstStar` still need small/one-off new queries described in
   * `lib/facts/milestones.ts`. Render-gate on `timeline.length` the same
   * way `achievements` is gated in story-reveal.tsx.
   */
  timeline: TimelineMilestone[];
  /**
   * #h17 — the single fun fact surfaced as the headline "highlight".
   * Previously this always resolved to `funFacts[0]`, so regenerating
   * the same user's wrapped for the same year showed the identical line
   * every time. Now picked via `pickHighlight` (lib/facts/highlight.ts),
   * a deterministic *weighted rotation* seeded on `${username}:${year}:${day}`
   * — still no randomness and no AI call (same inputs on the same day
   * give the same highlight), but the day-bucketed seed means it's no
   * longer pinned to index 0 forever. `null` only when there are no fun
   * facts at all (empty account).
   */
  highlight: string | null;
  funFacts: string[];
  personality: string;
}

/**
 * Fetches every data source a snapshot needs, computes every derived
 * stat, generates the personality line, and returns the assembled
 * result. Makes no caching decisions itself — a cache hit should short
 * -circuit before this is ever called.
 *
 * @throws whatever the underlying GitHub queries throw:
 *   `UserNotFoundError` for an unknown username,
 *   `RateLimitExceededError` if the local 55/hr budget is exhausted,
 *   or `GitHubGraphQLError` for any other GitHub-side failure. Claude
 *   failures do NOT throw — `generatePersonality` already falls back
 *   to a template-based line internally (see lib/claude.ts), so a
 *   Claude outage never fails the whole snapshot.
 */
export async function assembleWrappedSnapshot(
  username: string,
  year: number,
): Promise<WrappedSnapshot> {
  const [repoLanguageStats, calendarStats, previousYearCalendarStats, languageEvolution, socialActivity] =
    await Promise.all([
      getRepoLanguageStats(username),
      getContributionCalendarForYear(username, year),
      // Cheap year-over-year comparison ("compared to yourself" ticket):
      // same query, previous year — no new persistence layer needed.
      getContributionCalendarForYear(username, year - 1),
      getLanguageEvolution(username),
      getSocialActivity(username),
    ]);

  const topRepoNames = repoLanguageStats.repos
    .slice(0, FRAMEWORK_DETECTION_REPO_LIMIT)
    .map((repo) => repo.name);
  const { allFrameworks, frameworkCounts } = await detectFrameworksAcrossRepos(
    repoLanguageStats.username,
    topRepoNames,
  );

  const { score, tier } = computeDeveloperLevel({
    totalContributions: calendarStats.totalContributions,
    totalRepos: repoLanguageStats.totalRepos,
    totalStars: repoLanguageStats.totalStars,
    pullRequestsMerged: socialActivity.pullRequests.merged,
  });

  const { starsPerRepo, prMergeRate, prMergeRateCapped } = computeImpactMetrics({
    totalStars: repoLanguageStats.totalStars,
    totalRepos: repoLanguageStats.totalRepos,
    pullRequestsOpened: socialActivity.pullRequests.opened,
    pullRequestsMerged: socialActivity.pullRequests.merged,
  });

  // "One new repo every N days" (building-pace ticket) — one-line calc,
  // null (not 0) with zero repos since there's no meaningful pace to report.
  const daysPerRepo =
    repoLanguageStats.totalRepos > 0
      ? Math.round((daysInYear(year) / repoLanguageStats.totalRepos) * 10) / 10
      : null;

  const contributionsGrowth = computeYearOverYear(
    calendarStats.totalContributions,
    previousYearCalendarStats.totalContributions,
  );

  const mostProductiveDay = getMostProductiveDay(calendarStats.heatmap);
  const weekdayBreakdown = bucketByWeekday(calendarStats.heatmap);
  const activeDays = getActiveDayCount(calendarStats.heatmap);
  const activeDayPercent = getActiveDayPercent(calendarStats.heatmap);
  const monthlyBreakdown = bucketByMonth(calendarStats.heatmap);
  const peakMonth = getPeakMonth(calendarStats.heatmap);
  const quietestMonth = getQuietestMonth(calendarStats.heatmap);

  const topRepoStats =
    repoLanguageStats.repos.length > 0
      ? repoLanguageStats.repos.reduce((top, cur) => (cur.stars > top.stars ? cur : top))
      : null;
  const topRepo = topRepoStats
    ? {
        name: topRepoStats.name,
        stars: topRepoStats.stars,
        forks: topRepoStats.forks,
        primaryLanguage: topRepoStats.primaryLanguage,
        createdAt: topRepoStats.createdAt,
      }
    : null;

  // New-vs-maintained repo split (#h14/#h25) — pure classification over
  // the repos already fetched above, now that `createdAt` travels with
  // each one. See lib/github/repo-classifier.ts for the exact rules.
  const { newRepos, maintainedRepos } = classifyReposByAge(repoLanguageStats.repos, year);

  const funFacts = generateFunFacts(
    {
      totalRepos: repoLanguageStats.totalRepos,
      totalStars: repoLanguageStats.totalStars,
      totalForks: repoLanguageStats.totalForks,
      totalContributions: calendarStats.totalContributions,
      favoriteLanguage: repoLanguageStats.favoriteLanguage,
      languageCount: repoLanguageStats.languageBreakdown.length,
      longestStreak: calendarStats.streak.longest,
      currentStreak: calendarStats.streak.current,
      frameworks: allFrameworks,
      mostProductiveDay,
      pullRequestsMerged: socialActivity.pullRequests.merged,
      issuesClosed: socialActivity.issues.closed,
    },
    MAX_FUN_FACTS,
  );

  // #h17: day-bucketed seed — stable across reloads within the same day
  // (so the card doesn't visibly flicker between requests), but rotates
  // daily instead of being pinned to the same fact forever. Swap the
  // date segment for a request id instead if per-regeneration variety
  // (rather than per-day) turns out to be what's wanted.
  const highlight = pickHighlight(funFacts, `${username}:${year}:${new Date().toISOString().slice(0, 10)}`);

  const achievements = generateAchievements({
    longestStreak: calendarStats.streak.longest,
    totalContributions: calendarStats.totalContributions,
    languageCount: repoLanguageStats.languageBreakdown.length,
    totalRepos: repoLanguageStats.totalRepos,
    totalStars: repoLanguageStats.totalStars,
    totalForks: repoLanguageStats.totalForks,
    pullRequestsMerged: socialActivity.pullRequests.merged,
    frameworkCount: allFrameworks.length,
  });

  // GitHub timeline (milestone narrative). accountCreatedAt/firstStar are
  // `null` until their small dedicated queries exist (see the doc comment
  // on `timeline` above and lib/facts/milestones.ts); topRepo.createdAt
  // is populated as of #h14/#h25 — no extra fetch needed, same field
  // `repoAge` above already uses. generateTimeline() drops whatever isn't
  // there yet — never faked, never throws on the gaps.
  const timeline = generateTimeline({
    accountCreatedAt: null,
    topRepo: topRepo ? { name: topRepo.name, createdAt: topRepo.createdAt } : null,
    firstStar: null,
    streak: {
      longest: calendarStats.streak.longest,
      longestStartDate: calendarStats.streak.longestStartDate,
      longestEndDate: calendarStats.streak.longestEndDate,
    },
  });

  const personality = await generatePersonality({
    level: tier,
    longestStreak: calendarStats.streak.longest,
    topLanguage: repoLanguageStats.favoriteLanguage ?? undefined,
    reposCreated: repoLanguageStats.totalRepos,
    starsEarned: repoLanguageStats.totalStars,
  });

  const languageBreakdown: Record<string, number> = {};
  for (const entry of repoLanguageStats.languageBreakdown) {
    languageBreakdown[entry.name] = entry.percent;
  }

  return {
    username: repoLanguageStats.username,
    generatedAt: new Date().toISOString(),
    year,
    level: { tier, score },
    totalContributions: calendarStats.totalContributions,
    totalRepos: repoLanguageStats.totalRepos,
    streak: {
      longest: calendarStats.streak.longest,
      current: calendarStats.streak.current,
      longestStartDate: calendarStats.streak.longestStartDate,
      longestEndDate: calendarStats.streak.longestEndDate,
    },
    activityPattern: {
      mostProductiveDay,
      weekdayBreakdown,
      activeDays,
      activeDayPercent,
      monthlyBreakdown,
      peakMonth,
      quietestMonth,
    },
    languages: {
      favorite: repoLanguageStats.favoriteLanguage,
      breakdown: languageBreakdown,
      evolution: languageEvolution.evolution.map((entry) => ({
        year: entry.year,
        topLanguage: entry.topLanguage,
      })),
    },
    topRepo,
    heatmap: calendarStats.heatmap,
    social: {
      stars: repoLanguageStats.totalStars,
      forks: repoLanguageStats.totalForks,
      pullRequests: socialActivity.pullRequests,
      issues: socialActivity.issues,
      starsPerRepo,
      prMergeRate,
      prMergeRateCapped,
    },
    frameworks: allFrameworks,
    frameworkCounts,
    buildingPace: { daysPerRepo },
    achievements,
    repoAge: {
      newRepoCount: newRepos.length,
      maintainedRepoCount: maintainedRepos.length,
      newRepoNames: newRepos.map((repo) => repo.name),
      maintainedRepoNames: maintainedRepos.map((repo) => repo.name),
    },
    growth: { contributions: contributionsGrowth },
    timeline,
    highlight,
    funFacts,
    personality,
  };
}
