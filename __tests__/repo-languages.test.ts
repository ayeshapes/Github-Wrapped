import { afterEach, describe, expect, it, vi } from 'vitest';
import { githubGraphQL } from '@/lib/github/graphql-client';
import { getRepoLanguageStats } from '@/lib/github/queries/repo-languages';

vi.mock('@/lib/github/graphql-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/github/graphql-client')>(
    '@/lib/github/graphql-client',
  );
  return { ...actual, githubGraphQL: vi.fn() };
});

afterEach(() => {
  vi.restoreAllMocks();
});

const mockedGithubGraphQL = vi.mocked(githubGraphQL);

describe('getRepoLanguageStats', () => {
  it('aggregates stars, forks, and language bytes across repos', async () => {
    mockedGithubGraphQL.mockResolvedValue({
      user: {
        login: 'octocat',
        repositories: {
          totalCount: 2,
          nodes: [
            {
              name: 'repo-a',
              stargazerCount: 10,
              forkCount: 2,
              isPrivate: false,
              pushedAt: '2026-01-01T00:00:00Z',
              primaryLanguage: { name: 'TypeScript' },
              languages: {
                edges: [
                  { size: 800, node: { name: 'TypeScript', color: '#3178c6' } },
                  { size: 200, node: { name: 'CSS', color: '#563d7c' } },
                ],
              },
            },
            {
              name: 'repo-b',
              stargazerCount: 5,
              forkCount: 1,
              isPrivate: false,
              pushedAt: '2026-02-01T00:00:00Z',
              primaryLanguage: { name: 'Python' },
              languages: {
                edges: [{ size: 1000, node: { name: 'Python', color: '#3572A5' } }],
              },
            },
          ],
        },
      },
    });

    const stats = await getRepoLanguageStats('octocat');

    expect(stats.totalStars).toBe(15);
    expect(stats.totalForks).toBe(3);
    expect(stats.languageBytes).toEqual({ TypeScript: 800, CSS: 200, Python: 1000 });
    expect(stats.favoriteLanguage).toBe('Python');
    expect(stats.languageBreakdown[0]).toMatchObject({ name: 'Python', bytes: 1000, percent: 50 });
    expect(stats.repos).toHaveLength(2);
  });

  it('excludes private repos from aggregation', async () => {
    mockedGithubGraphQL.mockResolvedValue({
      user: {
        login: 'octocat',
        repositories: {
          totalCount: 1,
          nodes: [
            {
              name: 'secret-repo',
              stargazerCount: 100,
              forkCount: 10,
              isPrivate: true,
              pushedAt: '2026-01-01T00:00:00Z',
              primaryLanguage: null,
              languages: { edges: [{ size: 500, node: { name: 'Rust', color: '#dea584' } }] },
            },
          ],
        },
      },
    });

    const stats = await getRepoLanguageStats('octocat');

    expect(stats.totalStars).toBe(0);
    expect(stats.repos).toHaveLength(0);
    expect(stats.languageBytes).toEqual({});
  });

  it('throws when the user does not exist', async () => {
    mockedGithubGraphQL.mockResolvedValue({ user: null });

    await expect(getRepoLanguageStats('does-not-exist')).rejects.toThrow(/not found/);
  });
});
