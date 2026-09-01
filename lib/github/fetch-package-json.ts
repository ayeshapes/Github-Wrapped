import { detectFrameworks } from './frameworks';

/**
 * Fetches package.json straight from the raw content CDN
 * (raw.githubusercontent.com) rather than the GitHub REST/GraphQL APIs.
 * This is deliberate: it's a plain unauthenticated file fetch with its
 * own generous, separate rate limit, so it doesn't eat into the 60/hr
 * GraphQL budget in `lib/github/graphql-client.ts`. `HEAD` resolves to
 * the repo's default branch without us needing to look it up first.
 */
function packageJsonRawUrl(owner: string, repo: string): string {
  return `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/package.json`;
}

/**
 * Fetches and parses a single repo's package.json, returning the
 * frameworks detected in it. Returns an empty array (not an error) when
 * the repo has no package.json at the root — most repos, especially
 * non-JS ones, won't.
 */
export async function detectRepoFrameworks(owner: string, repo: string): Promise<string[]> {
  const response = await fetch(packageJsonRawUrl(owner, repo));

  if (!response.ok) {
    // 404 (no package.json) is the overwhelmingly common case here and
    // isn't an error condition — same treatment for any other non-2xx so
    // one repo's hiccup doesn't take down a whole-profile scan.
    return [];
  }

  const text = await response.text();
  return detectFrameworks(text);
}

export interface RepoFrameworkResult {
  repo: string;
  frameworks: string[];
}

/**
 * Runs `detectRepoFrameworks` across many repos with bounded concurrency,
 * and rolls the results up into a de-duplicated, frequency-sorted list —
 * the shape a "frameworks you use" wrapped-snapshot section wants.
 */
export async function detectFrameworksAcrossRepos(
  owner: string,
  repoNames: string[],
  concurrency = 5,
): Promise<{
  perRepo: RepoFrameworkResult[];
  frameworkCounts: Record<string, number>;
  allFrameworks: string[];
}> {
  const perRepo: RepoFrameworkResult[] = [];
  const queue = [...repoNames];

  async function worker() {
    while (queue.length > 0) {
      const repo = queue.shift();
      if (!repo) break;
      const frameworks = await detectRepoFrameworks(owner, repo);
      perRepo.push({ repo, frameworks });
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, repoNames.length) }, () => worker()),
  );

  const frameworkCounts: Record<string, number> = {};
  for (const { frameworks } of perRepo) {
    for (const name of frameworks) {
      frameworkCounts[name] = (frameworkCounts[name] ?? 0) + 1;
    }
  }

  const allFrameworks = Object.entries(frameworkCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  return { perRepo, frameworkCounts, allFrameworks };
}
