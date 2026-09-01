import { githubGraphQL, UserNotFoundError } from '../graphql-client';

/**
 * Same shape of data as `repo-languages.ts` (repos + byte-weighted
 * languages), but also pulls `createdAt` so we can bucket each repo's
 * language bytes by the year the repo was created. That gives a
 * "language evolution" timeline: what you were reaching for each year,
 * not just an all-time total.
 */
const LANGUAGE_EVOLUTION_QUERY = /* GraphQL */ `
  query LanguageEvolution($login: String!) {
    user(login: $login) {
      login
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: CREATED_AT, direction: ASC }
      ) {
        nodes {
          name
          createdAt
          isPrivate
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
              }
            }
          }
        }
      }
    }
  }
`;

interface LanguageEvolutionQueryResponse {
  user: {
    login: string;
    repositories: {
      nodes: Array<{
        name: string;
        createdAt: string;
        isPrivate: boolean;
        languages: { edges: Array<{ size: number; node: { name: string } }> };
      }>;
    };
  } | null;
}

export interface YearLanguageBreakdown {
  year: number;
  languageBytes: Record<string, number>;
  topLanguage: string | null;
}

export interface LanguageEvolutionStats {
  username: string;
  /** All-time byte totals, across every repo regardless of creation year. */
  overallLanguageBytes: Record<string, number>;
  /** All-time favorite: the single language with the most bytes overall. */
  favoriteLanguage: string | null;
  /** One entry per year that has at least one repo, oldest first — the timeline. */
  evolution: YearLanguageBreakdown[];
}

function addBytes(target: Record<string, number>, name: string, size: number): void {
  target[name] = (target[name] ?? 0) + size;
}

function topLanguageOf(bytes: Record<string, number>): string | null {
  const entries = Object.entries(bytes);
  if (entries.length === 0) return null;
  return entries.reduce((best, curr) => (curr[1] > best[1] ? curr : best))[0];
}

/**
 * Fetches repos (with creation year + languages) for `username` and
 * returns both an all-time favorite language and a year-by-year
 * evolution timeline, each entry byte-weighted per that year's repos.
 *
 * @throws {GitHubGraphQLError} if the user doesn't exist or the request fails.
 * @throws {RateLimitExceededError} if the local 60/hr budget is exhausted.
 */
export async function getLanguageEvolution(username: string): Promise<LanguageEvolutionStats> {
  const data = await githubGraphQL<LanguageEvolutionQueryResponse>(LANGUAGE_EVOLUTION_QUERY, {
    login: username,
  });

  if (!data.user) {
    throw new UserNotFoundError(username);
  }

  const repos = data.user.repositories.nodes.filter((r) => !r.isPrivate);

  const overallLanguageBytes: Record<string, number> = {};
  const byYear = new Map<number, Record<string, number>>();

  for (const repo of repos) {
    const year = new Date(repo.createdAt).getUTCFullYear();
    if (!byYear.has(year)) byYear.set(year, {});
    const yearBytes = byYear.get(year)!;

    for (const edge of repo.languages.edges) {
      addBytes(overallLanguageBytes, edge.node.name, edge.size);
      addBytes(yearBytes, edge.node.name, edge.size);
    }
  }

  const evolution: YearLanguageBreakdown[] = [...byYear.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([year, languageBytes]) => ({
      year,
      languageBytes,
      topLanguage: topLanguageOf(languageBytes),
    }));

  return {
    username: data.user.login,
    overallLanguageBytes,
    favoriteLanguage: topLanguageOf(overallLanguageBytes),
    evolution,
  };
}

export { LANGUAGE_EVOLUTION_QUERY };
