/**
 * "Most contributed-to" repo ranking — ranks by actual commit volume
 * rather than stars.
 *
 * ============================================================
 * STATUS: groundwork only. NOT wired into assembleWrappedSnapshot.
 * ============================================================
 *
 * The ticket's own action item is to confirm the GraphQL cost of fetching
 * a per-repo commit count (`defaultBranchRef.target.history.totalCount`)
 * across the repos already returned by `getRepoLanguageStats`, checked
 * against the app's existing 55/hr GitHub API budget. That's a real
 * GraphQL Explorer / live-token check against GitHub's cost calculator —
 * not something derivable from documentation or general knowledge, and
 * not something this sandbox has the credentials to run. Don't treat the
 * numbers or the "should be fine" framing below as verified; they're a
 * proposal to check, not a confirmed result.
 *
 * Draft query shape (for whoever runs the cost check):
 *
 *   query($login: String!, $repoNames: [String!]!) {
 *     user(login: $login) {
 *       repositories(first: 10, ...) {
 *         nodes {
 *           name
 *           defaultBranchRef {
 *             target {
 *               ... on Commit {
 *                 history(first: 0) {
 *                   totalCount
 *                 }
 *               }
 *             }
 *           }
 *         }
 *       }
 *     }
 *   }
 *
 * `history(first: 0)` fetches only the count, not commit nodes, to keep
 * the query cheap — but GitHub's GraphQL cost calculator, not this
 * comment, is the source of truth on whether that's actually cheap enough
 * at N repos.
 *
 * `COMMIT_COUNT_FETCH_REPO_LIMIT` below mirrors the existing
 * `FRAMEWORK_DETECTION_REPO_LIMIT = 10` pattern in assemble-snapshot.ts —
 * cap to the top-N most-recently-pushed repos rather than querying commit
 * counts for the full (up to 100) repo list. Treat 10 as a starting guess
 * to plug into the cost check, not a settled value — it may need to be
 * lower once the actual per-repo cost is known.
 */

/** Proposed cap, pending the GraphQL cost confirmation above — do not raise this without re-checking cost. */
export const COMMIT_COUNT_FETCH_REPO_LIMIT = 10;

export interface RepoWithCommitCount {
  name: string;
  commitCount: number;
  stars: number;
  primaryLanguage: string | null;
}

export interface RankedRepo extends RepoWithCommitCount {
  rank: number;
}

/**
 * Pure ranking step — safe to build and test now since it doesn't depend
 * on how the commit counts get fetched, only on having them. Ties broken
 * by star count, then name, for a stable order.
 *
 * Naming constraint from the ticket: call this "most contributed-to" in
 * any copy that uses it — never "most active", which would imply
 * issue/PR/review activity this ranking doesn't measure.
 */
export function rankMostContributedRepos(repos: RepoWithCommitCount[], limit = 5): RankedRepo[] {
  return [...repos]
    .sort((a, b) => b.commitCount - a.commitCount || b.stars - a.stars || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((repo, index) => ({ ...repo, rank: index + 1 }));
}
