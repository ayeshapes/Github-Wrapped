import { githubGraphQL, UserNotFoundError } from '../graphql-client';

/**
 * Single query pulling everything the "languages" and "social" sections of
 * a wrapped snapshot need: a user's repos with star/fork counts and the
 * byte-weighted language breakdown for each.
 *
 * Scoped to `first: 100` repos ordered by most recently pushed, and the
 * top `first: 10` languages per repo by bytes — one round trip, no
 * pagination. That covers the vast majority of profiles; accounts with
 * 100+ repos will only see their most recently active ones reflected,
 * which is an acceptable tradeoff for a "wrapped"-style yearly summary.
 */
const REPOS_AND_LANGUAGES_QUERY = /* GraphQL */ `
  query RepoLanguages($login: String!) {
    user(login: $login) {
      login
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          stargazerCount
          forkCount
          isPrivate
          createdAt
          pushedAt
          primaryLanguage {
            name
          }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

interface RepoLanguagesQueryResponse {
  user: {
    login: string;
    repositories: {
      totalCount: number;
      nodes: Array<{
        name: string;
        stargazerCount: number;
        forkCount: number;
        isPrivate: boolean;
        createdAt: string;
        pushedAt: string;
        primaryLanguage: { name: string } | null;
        languages: {
          edges: Array<{ size: number; node: { name: string; color: string | null } }>;
        };
      }>;
    };
  } | null;
}

export interface RepoLanguageStats {
  username: string;
  totalRepos: number;
  totalStars: number;
  totalForks: number;
  /** Byte total per language, summed across every repo. */
  languageBytes: Record<string, number>;
  /** Same data, sorted descending and normalized to a 0–100 percentage. */
  languageBreakdown: Array<{ name: string; bytes: number; percent: number; color: string | null }>;
  favoriteLanguage: string | null;
  repos: Array<{
    name: string;
    stars: number;
    forks: number;
    primaryLanguage: string | null;
    /** ISO 8601 timestamp of repo creation (#h14). Feeds `classifyReposByAge` / `countReposCreatedByEndOfYear` in `lib/github/repo-classifier.ts`. */
    createdAt: string;
    /** ISO 8601 timestamp of the most recent push to the default branch — matches the query's `orderBy: PUSHED_AT DESC`. */
    pushedAt: string;
  }>;
}

/**
 * Fetches and aggregates repo/star/fork/language data for a GitHub
 * username in one GraphQL round trip.
 *
 * @throws {GitHubGraphQLError} if the user doesn't exist or the request fails.
 * @throws {RateLimitExceededError} if the local 60/hr budget is exhausted.
 */
export async function getRepoLanguageStats(username: string): Promise<RepoLanguageStats> {
  const data = await githubGraphQL<RepoLanguagesQueryResponse>(REPOS_AND_LANGUAGES_QUERY, {
    login: username,
  });

  if (!data.user) {
    throw new UserNotFoundError(username);
  }

  const repos = data.user.repositories.nodes.filter((r) => !r.isPrivate);

  const languageBytes: Record<string, number> = {};
  const languageColors: Record<string, string | null> = {};
  let totalStars = 0;
  let totalForks = 0;

  for (const repo of repos) {
    totalStars += repo.stargazerCount;
    totalForks += repo.forkCount;

    for (const edge of repo.languages.edges) {
      languageBytes[edge.node.name] = (languageBytes[edge.node.name] ?? 0) + edge.size;
      languageColors[edge.node.name] = edge.node.color;
    }
  }

  const totalBytes = Object.values(languageBytes).reduce((sum, n) => sum + n, 0);

  const languageBreakdown = Object.entries(languageBytes)
    .map(([name, bytes]) => ({
      name,
      bytes,
      percent: totalBytes > 0 ? Math.round((bytes / totalBytes) * 1000) / 10 : 0,
      color: languageColors[name] ?? null,
    }))
    .sort((a, b) => b.bytes - a.bytes);

  return {
    username: data.user.login,
    totalRepos: data.user.repositories.totalCount,
    totalStars,
    totalForks,
    languageBytes,
    languageBreakdown,
    favoriteLanguage: languageBreakdown[0]?.name ?? null,
    repos: repos.map((r) => ({
      name: r.name,
      stars: r.stargazerCount,
      forks: r.forkCount,
      primaryLanguage: r.primaryLanguage?.name ?? null,
      createdAt: r.createdAt,
      pushedAt: r.pushedAt,
    })),
  };
}

export { REPOS_AND_LANGUAGES_QUERY };
