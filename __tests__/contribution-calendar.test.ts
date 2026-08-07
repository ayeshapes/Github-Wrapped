import { afterEach, describe, expect, it, vi } from 'vitest';
import { githubGraphQL } from '@/lib/github/graphql-client';
import {
  calculateStreaks,
  getContributionCalendar,
  type HeatmapDay,
} from '@/lib/github/queries/contribution-calendar';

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

function day(date: string, count: number): HeatmapDay {
  return { date, count };
}

describe('calculateStreaks', () => {
  it('finds the longest streak and reports its date range', () => {
    const heatmap = [
      day('2026-01-01', 1),
      day('2026-01-02', 1),
      day('2026-01-03', 0),
      day('2026-01-04', 1),
      day('2026-01-05', 1),
      day('2026-01-06', 1),
      day('2026-01-07', 0),
    ];

    const streak = calculateStreaks(heatmap);

    expect(streak.longest).toBe(3);
    expect(streak.longestStartDate).toBe('2026-01-04');
    expect(streak.longestEndDate).toBe('2026-01-06');
  });

  it('computes the current streak as consecutive active days ending at the last entry', () => {
    const heatmap = [
      day('2026-01-01', 1),
      day('2026-01-02', 0),
      day('2026-01-03', 1),
      day('2026-01-04', 1),
    ];

    const streak = calculateStreaks(heatmap);

    expect(streak.current).toBe(2);
    expect(streak.currentStartDate).toBe('2026-01-03');
  });

  it('reports a zero current streak when the last day has no contributions', () => {
    const heatmap = [day('2026-01-01', 3), day('2026-01-02', 0)];

    const streak = calculateStreaks(heatmap);

    expect(streak.current).toBe(0);
    expect(streak.currentStartDate).toBeNull();
  });

  it('handles an all-zero calendar', () => {
    const heatmap = [day('2026-01-01', 0), day('2026-01-02', 0)];

    const streak = calculateStreaks(heatmap);

    expect(streak.longest).toBe(0);
    expect(streak.current).toBe(0);
  });
});

describe('getContributionCalendar', () => {
  it('flattens weeks into a sorted heatmap and derives streaks', async () => {
    mockedGithubGraphQL.mockResolvedValue({
      user: {
        login: 'octocat',
        contributionsCollection: {
          contributionCalendar: {
            totalContributions: 4,
            weeks: [
              {
                contributionDays: [
                  { date: '2026-01-02', contributionCount: 1 },
                  { date: '2026-01-01', contributionCount: 2 },
                ],
              },
              {
                contributionDays: [{ date: '2026-01-03', contributionCount: 1 }],
              },
            ],
          },
        },
      },
    });

    const stats = await getContributionCalendar(
      'octocat',
      '2026-01-01T00:00:00Z',
      '2026-01-31T23:59:59Z',
    );

    expect(stats.totalContributions).toBe(4);
    expect(stats.heatmap.map((d) => d.date)).toEqual(['2026-01-01', '2026-01-02', '2026-01-03']);
    expect(stats.streak.longest).toBe(3);
  });

  it('throws when the user does not exist', async () => {
    mockedGithubGraphQL.mockResolvedValue({ user: null });

    await expect(
      getContributionCalendar('nope', '2026-01-01T00:00:00Z', '2026-01-31T23:59:59Z'),
    ).rejects.toThrow(/not found/);
  });
});
