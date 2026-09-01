import { githubGraphQL, UserNotFoundError } from '../graphql-client';

/**
 * Fetches pull-request and issue counts for a username — the query
 * `lib/level/score.ts` and `lib/facts/fun-facts-generator.ts` were both
 * already built to accept (`pullRequestsMerged`, `issuesClosed`) but
 * that nothing in the codebase provided, per the backend audit's §2.3
 * and §2.8 gaps. `assembleWrappedSnapshot` was silently passing 0/undefined
 * for all of these; this is the query that lets it pass real numbers.
 *
 * Uses GraphQL's connection `totalCount` (not the nodes themselves) for
 * every count here, so this is four cheap counts in one round trip —
 * no per-PR/per-issue data is fetched or paginated.
 */
const SOCIAL_ACTIVITY_QUERY = /* GraphQL */ `
  query SocialActivity($login: String!) {
    user(login: $login) {
      login
      pullRequestsOpened: pullRequests {
        totalCount
      }
      pullRequestsMerged: pullRequests(states: MERGED) {
        totalCount
      }
      issuesOpened: issues {
        totalCount
      }
      issuesClosed: issues(states: CLOSED) {
        totalCount
      }
    }
  }
`;

interface SocialActivityQueryResponse {
  user: {
    login: string;
    pullRequestsOpened: { totalCount: number };
    pullRequestsMerged: { totalCount: number };
    issuesOpened: { totalCount: number };
    issuesClosed: { totalCount: number };
  } | null;
}

export interface SocialActivityStats {
  username: string;
  pullRequests: { opened: number; merged: number };
  issues: { opened: number; closed: number };
}

/**
 * Fetches PR/issue counts for `username` in one GraphQL round trip.
 *
 * @throws {UserNotFoundError} if the user doesn't exist.
 * @throws {RateLimitExceededError} if the local 55/hr budget is exhausted.
 */
export async function getSocialActivity(username: string): Promise<SocialActivityStats> {
  const data = await githubGraphQL<SocialActivityQueryResponse>(SOCIAL_ACTIVITY_QUERY, {
    login: username,
  });

  if (!data.user) {
    throw new UserNotFoundError(username);
  }

  return {
    username: data.user.login,
    pullRequests: {
      opened: data.user.pullRequestsOpened.totalCount,
      merged: data.user.pullRequestsMerged.totalCount,
    },
    issues: {
      opened: data.user.issuesOpened.totalCount,
      closed: data.user.issuesClosed.totalCount,
    },
  };
}

export { SOCIAL_ACTIVITY_QUERY };
