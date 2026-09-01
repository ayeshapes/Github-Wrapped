import { describe, expect, it } from 'vitest';
import { rankMostContributedRepos, type RepoWithCommitCount } from '@/lib/github/most-contributed-repos';

function repo(overrides: Partial<RepoWithCommitCount> & { name: string }): RepoWithCommitCount {
  return {
    commitCount: 0,
    stars: 0,
    primaryLanguage: null,
    ...overrides,
  };
}

describe('rankMostContributedRepos', () => {
  it('ranks repos by descending commit count', () => {
    const repos = [
      repo({ name: 'low', commitCount: 5 }),
      repo({ name: 'high', commitCount: 500 }),
      repo({ name: 'mid', commitCount: 50 }),
    ];

    const ranked = rankMostContributedRepos(repos);

    expect(ranked.map((r) => r.name)).toEqual(['high', 'mid', 'low']);
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 3]);
  });

  it('breaks a commit-count tie by star count', () => {
    const repos = [
      repo({ name: 'fewer-stars', commitCount: 100, stars: 2 }),
      repo({ name: 'more-stars', commitCount: 100, stars: 50 }),
    ];

    const ranked = rankMostContributedRepos(repos);

    expect(ranked.map((r) => r.name)).toEqual(['more-stars', 'fewer-stars']);
  });

  it('breaks a commit-count and star tie by name for a stable order', () => {
    const repos = [
      repo({ name: 'zeta', commitCount: 10, stars: 1 }),
      repo({ name: 'alpha', commitCount: 10, stars: 1 }),
    ];

    const ranked = rankMostContributedRepos(repos);

    expect(ranked.map((r) => r.name)).toEqual(['alpha', 'zeta']);
  });

  it('respects the limit parameter', () => {
    const repos = Array.from({ length: 8 }, (_, i) => repo({ name: `repo-${i}`, commitCount: i }));

    expect(rankMostContributedRepos(repos, 3)).toHaveLength(3);
  });

  it('defaults to a limit of 5', () => {
    const repos = Array.from({ length: 8 }, (_, i) => repo({ name: `repo-${i}`, commitCount: i }));

    expect(rankMostContributedRepos(repos)).toHaveLength(5);
  });

  it('does not mutate the input array', () => {
    const repos = [repo({ name: 'a', commitCount: 1 }), repo({ name: 'b', commitCount: 2 })];
    const original = [...repos];

    rankMostContributedRepos(repos);

    expect(repos).toEqual(original);
  });

  it('returns an empty array for an empty input', () => {
    expect(rankMostContributedRepos([])).toEqual([]);
  });
});
