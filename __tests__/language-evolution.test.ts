import { afterEach, describe, expect, it, vi } from 'vitest';
import { githubGraphQL } from '@/lib/github/graphql-client';
import { getLanguageEvolution } from '@/lib/github/queries/language-evolution';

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

function repo(
  name: string,
  createdAt: string,
  languages: Array<[string, number]>,
  isPrivate = false,
) {
  return {
    name,
    createdAt,
    isPrivate,
    languages: { edges: languages.map(([lang, size]) => ({ size, node: { name: lang } })) },
  };
}

describe('getLanguageEvolution', () => {
  it('buckets language bytes by repo creation year, oldest first', async () => {
    mockedGithubGraphQL.mockResolvedValue({
      user: {
        login: 'octocat',
        repositories: {
          nodes: [
            repo('old-js-project', '2023-05-01T00:00:00Z', [['JavaScript', 1000]]),
            repo('ts-migration', '2024-06-01T00:00:00Z', [
              ['TypeScript', 800],
              ['JavaScript', 200],
            ]),
            repo('go-service', '2025-01-01T00:00:00Z', [['Go', 500]]),
          ],
        },
      },
    });

    const stats = await getLanguageEvolution('octocat');

    expect(stats.evolution.map((e) => e.year)).toEqual([2023, 2024, 2025]);
    expect(stats.evolution[0].topLanguage).toBe('JavaScript');
    expect(stats.evolution[1].topLanguage).toBe('TypeScript');
    expect(stats.evolution[2].topLanguage).toBe('Go');
  });

  it('computes the all-time favorite from total bytes across all years', async () => {
    mockedGithubGraphQL.mockResolvedValue({
      user: {
        login: 'octocat',
        repositories: {
          nodes: [
            repo('a', '2024-01-01T00:00:00Z', [['Python', 300]]),
            repo('b', '2025-01-01T00:00:00Z', [
              ['Python', 300],
              ['Rust', 100],
            ]),
          ],
        },
      },
    });

    const stats = await getLanguageEvolution('octocat');

    expect(stats.favoriteLanguage).toBe('Python');
    expect(stats.overallLanguageBytes).toEqual({ Python: 600, Rust: 100 });
  });

  it('excludes private repos', async () => {
    mockedGithubGraphQL.mockResolvedValue({
      user: {
        login: 'octocat',
        repositories: {
          nodes: [repo('secret', '2024-01-01T00:00:00Z', [['Rust', 999]], true)],
        },
      },
    });

    const stats = await getLanguageEvolution('octocat');

    expect(stats.evolution).toEqual([]);
    expect(stats.favoriteLanguage).toBeNull();
  });

  it('throws when the user does not exist', async () => {
    mockedGithubGraphQL.mockResolvedValue({ user: null });

    await expect(getLanguageEvolution('nope')).rejects.toThrow(/not found/);
  });
});
