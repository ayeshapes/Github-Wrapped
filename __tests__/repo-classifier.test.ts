import { describe, expect, it } from 'vitest';
import { classifyReposByAge, countReposCreatedByEndOfYear, type ClassifiableRepo } from '@/lib/github/repo-classifier';

function repo(overrides: Partial<ClassifiableRepo> & { name: string }): ClassifiableRepo {
  return {
    createdAt: '2020-01-01T00:00:00Z',
    pushedAt: '2020-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('classifyReposByAge', () => {
  it('classifies a repo created this year as new', () => {
    const repos = [repo({ name: 'fresh', createdAt: '2026-03-15T00:00:00Z', pushedAt: '2026-06-01T00:00:00Z' })];

    const { newRepos, maintainedRepos } = classifyReposByAge(repos, 2026);

    expect(newRepos.map((r) => r.name)).toEqual(['fresh']);
    expect(maintainedRepos).toEqual([]);
  });

  it('classifies an older repo pushed to this year as maintained', () => {
    const repos = [
      repo({ name: 'old-and-active', createdAt: '2022-01-01T00:00:00Z', pushedAt: '2026-05-01T00:00:00Z' }),
    ];

    const { newRepos, maintainedRepos } = classifyReposByAge(repos, 2026);

    expect(maintainedRepos.map((r) => r.name)).toEqual(['old-and-active']);
    expect(newRepos).toEqual([]);
  });

  it('excludes an older repo that was not pushed to this year from both buckets', () => {
    const repos = [
      repo({ name: 'dormant', createdAt: '2019-01-01T00:00:00Z', pushedAt: '2023-01-01T00:00:00Z' }),
    ];

    const { newRepos, maintainedRepos } = classifyReposByAge(repos, 2026);

    expect(newRepos).toEqual([]);
    expect(maintainedRepos).toEqual([]);
  });

  it('excludes a repo created after the wrapped year from both buckets', () => {
    const repos = [
      repo({ name: 'from-the-future', createdAt: '2027-01-01T00:00:00Z', pushedAt: '2027-01-01T00:00:00Z' }),
    ];

    const { newRepos, maintainedRepos } = classifyReposByAge(repos, 2026);

    expect(newRepos).toEqual([]);
    expect(maintainedRepos).toEqual([]);
  });

  it('sorts a mixed set of repos into the correct buckets', () => {
    const repos = [
      repo({ name: 'new-repo', createdAt: '2026-02-01T00:00:00Z', pushedAt: '2026-02-10T00:00:00Z' }),
      repo({ name: 'maintained-repo', createdAt: '2021-06-01T00:00:00Z', pushedAt: '2026-07-01T00:00:00Z' }),
      repo({ name: 'dormant-repo', createdAt: '2018-01-01T00:00:00Z', pushedAt: '2019-01-01T00:00:00Z' }),
    ];

    const { newRepos, maintainedRepos } = classifyReposByAge(repos, 2026);

    expect(newRepos.map((r) => r.name)).toEqual(['new-repo']);
    expect(maintainedRepos.map((r) => r.name)).toEqual(['maintained-repo']);
  });

  it('returns empty buckets for an empty repo list', () => {
    expect(classifyReposByAge([], 2026)).toEqual({ newRepos: [], maintainedRepos: [] });
  });
});

describe('countReposCreatedByEndOfYear', () => {
  it('counts repos created on or before Dec 31 of the given year', () => {
    const repos = [
      repo({ name: 'early-2025', createdAt: '2025-01-01T00:00:00Z' }),
      repo({ name: 'end-of-2025', createdAt: '2025-12-31T23:59:59Z' }),
      repo({ name: 'early-2026', createdAt: '2026-01-01T00:00:00Z' }),
    ];

    expect(countReposCreatedByEndOfYear(repos, 2025)).toBe(2);
  });

  it('excludes repos created after the cutoff year', () => {
    const repos = [repo({ name: 'future', createdAt: '2027-06-01T00:00:00Z' })];

    expect(countReposCreatedByEndOfYear(repos, 2026)).toBe(0);
  });

  it('returns 0 for an empty repo list', () => {
    expect(countReposCreatedByEndOfYear([], 2026)).toBe(0);
  });

  it('counts every repo when all predate the cutoff by a wide margin', () => {
    const repos = [
      repo({ name: 'old-1', createdAt: '2015-01-01T00:00:00Z' }),
      repo({ name: 'old-2', createdAt: '2018-06-15T00:00:00Z' }),
    ];

    expect(countReposCreatedByEndOfYear(repos, 2026)).toBe(2);
  });
});
