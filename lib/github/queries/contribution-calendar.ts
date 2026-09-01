import { githubGraphQL, UserNotFoundError } from '../graphql-client';
import { formatHeatmap, type HeatmapDay } from '../heatmap-formatter';

/**
 * Pulls day-level contribution counts from `contributionsCollection.
 * contributionCalendar` — this is the field GitHub's own profile page
 * uses to draw the green squares. It's pre-aggregated server-side, so we
 * get one count per calendar day without ever touching per-commit
 * timestamps (no repo walking, no commit history, no timezone-of-commit
 * questions to worry about).
 *
 * `contributionsCollection` is capped by GitHub to a max ~1 year window
 * per call, so callers pass an explicit `from`/`to` (see `getContributionCalendar`
 * below for a year-scoped convenience wrapper).
 */
const CONTRIBUTION_CALENDAR_QUERY = /* GraphQL */ `
  query ContributionCalendar($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

interface ContributionCalendarQueryResponse {
  user: {
    login: string;
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: number;
        weeks: Array<{
          contributionDays: Array<{ date: string; contributionCount: number }>;
        }>;
      };
    };
  } | null;
}

export interface StreakInfo {
  longest: number;
  longestStartDate: string | null;
  longestEndDate: string | null;
  current: number;
  currentStartDate: string | null;
}

export interface ContributionCalendarStats {
  username: string;
  totalContributions: number;
  heatmap: HeatmapDay[];
  streak: StreakInfo;
}

// Re-exported so existing importers of the calendar module keep working;
// the canonical definition and formatting logic now live in heatmap-formatter.ts.
export type { HeatmapDay };

/**
 * Walks the flattened, date-sorted heatmap once and derives both the
 * longest streak in the window and the current streak (consecutive days
 * with count > 0 ending at the most recent day in the window).
 */
export function calculateStreaks(heatmap: HeatmapDay[]): StreakInfo {
  let longest = 0;
  let longestStart: string | null = null;
  let longestEnd: string | null = null;

  let runLength = 0;
  let runStart: string | null = null;

  for (const day of heatmap) {
    if (day.count > 0) {
      if (runLength === 0) runStart = day.date;
      runLength += 1;

      if (runLength > longest) {
        longest = runLength;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      runLength = 0;
      runStart = null;
    }
  }

  // Current streak: walk backwards from the last day while count > 0.
  let current = 0;
  let currentStart: string | null = null;
  for (let i = heatmap.length - 1; i >= 0; i--) {
    if (heatmap[i].count > 0) {
      current += 1;
      currentStart = heatmap[i].date;
    } else {
      break;
    }
  }

  return {
    longest,
    longestStartDate: longestStart,
    longestEndDate: longestEnd,
    current,
    currentStartDate: currentStart,
  };
}

/**
 * Fetches the contribution calendar for `username` between `from` and
 * `to` (ISO 8601 datetimes) and derives the heatmap + streak stats.
 *
 * @throws {GitHubGraphQLError} if the user doesn't exist or the request fails.
 * @throws {RateLimitExceededError} if the local 60/hr budget is exhausted.
 */
export async function getContributionCalendar(
  username: string,
  from: string,
  to: string,
): Promise<ContributionCalendarStats> {
  const data = await githubGraphQL<ContributionCalendarQueryResponse>(CONTRIBUTION_CALENDAR_QUERY, {
    login: username,
    from,
    to,
  });

  if (!data.user) {
    throw new UserNotFoundError(username);
  }

  const { contributionCalendar } = data.user.contributionsCollection;
  const heatmap = formatHeatmap(contributionCalendar.weeks);

  return {
    username: data.user.login,
    totalContributions: contributionCalendar.totalContributions,
    heatmap,
    streak: calculateStreaks(heatmap),
  };
}

/** Convenience wrapper: fetches the full calendar year (Jan 1 – Dec 31) for `year`. */
export async function getContributionCalendarForYear(
  username: string,
  year: number,
): Promise<ContributionCalendarStats> {
  return getContributionCalendar(username, `${year}-01-01T00:00:00Z`, `${year}-12-31T23:59:59Z`);
}

export { CONTRIBUTION_CALENDAR_QUERY };
