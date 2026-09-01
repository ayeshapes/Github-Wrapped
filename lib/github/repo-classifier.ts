/**
 * Classifies repos into "new this year" vs "maintained from an earlier
 * year" (#h14) — a pure function over already-fetched repo metadata, no
 * GitHub calls of its own.
 *
 * `createdAt` is now selected/parsed by `repo-languages.ts` (#h14) and
 * wired into `assembleWrappedSnapshot`'s `repoAge` via `classifyReposByAge`
 * (#h25) — see that function for the full integration.
 */

export interface ClassifiableRepo {
  name: string;
  /** ISO 8601 timestamp of repo creation. */
  createdAt: string;
  /** ISO 8601 timestamp of the most recent push to the default branch. */
  pushedAt: string;
}

export interface RepoAgeClassification {
  /** Created during `year`. */
  newRepos: ClassifiableRepo[];
  /** Created before `year`, but still pushed to during `year` — i.e. actively kept up, not abandoned. */
  maintainedRepos: ClassifiableRepo[];
}

/**
 * A repo can also fall into neither bucket, and that's intentional, not a
 * bug: a repo created after `year` (clock skew, wrong year requested) isn't
 * "new" for this wrapped; a repo created before `year` but never pushed to
 * during it wasn't maintained during it either — it just existed.
 */
export function classifyReposByAge(repos: ClassifiableRepo[], year: number): RepoAgeClassification {
  const newRepos: ClassifiableRepo[] = [];
  const maintainedRepos: ClassifiableRepo[] = [];

  for (const repo of repos) {
    const createdYear = new Date(repo.createdAt).getUTCFullYear();

    if (createdYear === year) {
      newRepos.push(repo);
      continue;
    }

    if (createdYear < year) {
      const pushedYear = new Date(repo.pushedAt).getUTCFullYear();
      if (pushedYear === year) {
        maintainedRepos.push(repo);
      }
    }
  }

  return { newRepos, maintainedRepos };
}

/**
 * How many of `repos` existed by the end of `year` — i.e. `createdAt` on
 * or before Dec 31 of that year. Gives a point-in-time repo count for the
 * year-over-year "repos" comparison: once `createdAt` is available
 * per-repo (#h14's data gap), `previous = countReposCreatedByEndOfYear(repos, year - 1)`
 * needs no second GitHub query — it's a filter over data already fetched
 * for the *current* wrapped, unlike stars (see the growth doc comment in
 * assemble-snapshot.ts for why stars can't do the same trick).
 */
export function countReposCreatedByEndOfYear(repos: ClassifiableRepo[], year: number): number {
  const cutoff = Date.UTC(year, 11, 31, 23, 59, 59, 999);
  return repos.filter((repo) => new Date(repo.createdAt).getTime() <= cutoff).length;
}

/*
 * ---------------------------------------------------------------------
 * INTEGRATION NOTE — not applied, since lib/github/queries/repo-languages.ts
 * isn't available to edit directly. To wire this up:
 *
 * 1. In REPOS_AND_LANGUAGES_QUERY, add `createdAt` alongside the existing
 *    `pushedAt` field on each repo node:
 *
 *      repositories(...) {
 *        nodes {
 *          name
 *          createdAt   # <-- add this
 *          pushedAt
 *          stargazerCount
 *          forkCount
 *          primaryLanguage { name }
 *          ...
 *        }
 *      }
 *
 * 2. Wherever the response is parsed into `RepoLanguageStats.repos`, carry
 *    `createdAt` through onto each parsed repo object (and `pushedAt` too,
 *    if it isn't already exposed there — as of the current type it's only
 *    used internally for sort order, not returned).
 *
 * 3. In assembleWrappedSnapshot (lib/wrapped/assemble-snapshot.ts), once
 *    repoLanguageStats.repos carries both fields:
 *
 *      const { newRepos, maintainedRepos } = classifyReposByAge(
 *        repoLanguageStats.repos,
 *        year,
 *      );
 *
 *      // then add to the returned snapshot, e.g.:
 *      repoAge: {
 *        newRepoCount: newRepos.length,
 *        maintainedRepoCount: maintainedRepos.length,
 *        newRepoNames: newRepos.map((r) => r.name),
 *        maintainedRepoNames: maintainedRepos.map((r) => r.name),
 *      },
 * ---------------------------------------------------------------------
 */
