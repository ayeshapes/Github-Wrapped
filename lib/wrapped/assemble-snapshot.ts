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
import { getMostProductiveDay } from '@/lib/github/activity-pattern';
import { computeDeveloperLevel } from '@/lib/level/score';
import { generateFunFacts } from '@/lib/facts/fun-facts-generator';
import { generatePersonality } from '@/lib/claude';
import type { DeveloperTier } from '@/lib/og/tier-styles';

/** How many of a user's most-recently-pushed repos to check for package.json/frameworks — matches docs §5.2's "top ~10". */
const FRAMEWORK_DETECTION_REPO_LIMIT = 10;

/** Up to this many fun facts get included in a snapshot (docs §6's fun-facts row, and fun-facts-generator's own default). */
const MAX_FUN_FACTS = 5;

export interface WrappedSnapshot {
  username: string;
  /** ISO 8601 timestamp of when this snapshot was generated — not cached data being replayed unchanged forever. */
  generatedAt: string;
  year: number;
  level: { tier: DeveloperTier; score: number };
  streak: { longest: number; current: number };
  activityPattern: {
    /** Bucketed from the contribution calendar (#x88d61). Peak hour is deliberately not included — see lib/github/activity-pattern.ts. */
    mostProductiveDay: string | null;
  };
  languages: {
    favorite: string | null;
    /** Language name → percent of total bytes, descending. */
    breakdown: Record<string, number>;
    evolution: Array<{ year: number; topLanguage: string | null }>;
  };
  heatmap: HeatmapDay[];
  social: {
    stars: number;
    forks: number;
    pullRequests: { opened: number; merged: number };
    issues: { opened: number; closed: number };
  };
  frameworks: string[];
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
  const [repoLanguageStats, calendarStats, languageEvolution, socialActivity] = await Promise.all([
    getRepoLanguageStats(username),
    getContributionCalendarForYear(username, year),
    getLanguageEvolution(username),
    getSocialActivity(username),
  ]);

  const topRepoNames = repoLanguageStats.repos
    .slice(0, FRAMEWORK_DETECTION_REPO_LIMIT)
    .map((repo) => repo.name);
  const { allFrameworks } = await detectFrameworksAcrossRepos(
    repoLanguageStats.username,
    topRepoNames,
  );

  const { score, tier } = computeDeveloperLevel({
    totalContributions: calendarStats.totalContributions,
    totalRepos: repoLanguageStats.totalRepos,
    totalStars: repoLanguageStats.totalStars,
    pullRequestsMerged: socialActivity.pullRequests.merged,
  });

  const mostProductiveDay = getMostProductiveDay(calendarStats.heatmap);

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
    streak: { longest: calendarStats.streak.longest, current: calendarStats.streak.current },
    activityPattern: { mostProductiveDay },
    languages: {
      favorite: repoLanguageStats.favoriteLanguage,
      breakdown: languageBreakdown,
      evolution: languageEvolution.evolution.map((entry) => ({
        year: entry.year,
        topLanguage: entry.topLanguage,
      })),
    },
    heatmap: calendarStats.heatmap,
    social: {
      stars: repoLanguageStats.totalStars,
      forks: repoLanguageStats.totalForks,
      pullRequests: socialActivity.pullRequests,
      issues: socialActivity.issues,
    },
    frameworks: allFrameworks,
    funFacts,
    personality,
  };
}
