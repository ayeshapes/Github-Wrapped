import { afterEach, describe, expect, it, vi } from 'vitest';
import { assembleWrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getRepoLanguageStats } from '@/lib/github/queries/repo-languages';
import { getContributionCalendarForYear } from '@/lib/github/queries/contribution-calendar';
import { getLanguageEvolution } from '@/lib/github/queries/language-evolution';
import { getSocialActivity } from '@/lib/github/queries/social-activity';
import { detectFrameworksAcrossRepos } from '@/lib/github/fetch-package-json';
import { generatePersonality } from '@/lib/claude';
import { UserNotFoundError } from '@/lib/github/graphql-client';

vi.mock('@/lib/github/queries/repo-languages', () => ({
  getRepoLanguageStats: vi.fn(),
}));
vi.mock('@/lib/github/queries/contribution-calendar', () => ({
  getContributionCalendarForYear: vi.fn(),
}));
vi.mock('@/lib/github/queries/language-evolution', () => ({
  getLanguageEvolution: vi.fn(),
}));
vi.mock('@/lib/github/queries/social-activity', () => ({
  getSocialActivity: vi.fn(),
}));
vi.mock('@/lib/github/fetch-package-json', () => ({
  detectFrameworksAcrossRepos: vi.fn(),
}));
vi.mock('@/lib/claude', () => ({
  generatePersonality: vi.fn(),
}));

const mockedGetRepoLanguageStats = vi.mocked(getRepoLanguageStats);
const mockedGetContributionCalendarForYear = vi.mocked(getContributionCalendarForYear);
const mockedGetLanguageEvolution = vi.mocked(getLanguageEvolution);
const mockedGetSocialActivity = vi.mocked(getSocialActivity);
const mockedDetectFrameworksAcrossRepos = vi.mocked(detectFrameworksAcrossRepos);
const mockedGeneratePersonality = vi.mocked(generatePersonality);

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function setUpHappyPathMocks() {
  mockedGetRepoLanguageStats.mockResolvedValue({
    username: 'octocat',
    totalRepos: 12,
    totalStars: 340,
    totalForks: 40,
    languageBytes: { TypeScript: 8000, Python: 2000 },
    languageBreakdown: [
      { name: 'TypeScript', bytes: 8000, percent: 80, color: '#3178c6' },
      { name: 'Python', bytes: 2000, percent: 20, color: '#3572A5' },
    ],
    favoriteLanguage: 'TypeScript',
    repos: [
      {
        name: 'repo-a',
        stars: 300,
        forks: 30,
        primaryLanguage: 'TypeScript',
        createdAt: '2023-05-01T00:00:00Z',
        pushedAt: '2026-06-01T00:00:00Z',
      },
      {
        name: 'repo-b',
        stars: 40,
        forks: 10,
        primaryLanguage: 'Python',
        createdAt: '2026-02-01T00:00:00Z',
        pushedAt: '2026-03-01T00:00:00Z',
      },
    ],
  });

  mockedGetContributionCalendarForYear.mockResolvedValue({
    username: 'octocat',
    totalContributions: 900,
    heatmap: [
      { date: '2026-01-06', count: 5 }, // Tuesday
      { date: '2026-01-07', count: 0 },
    ],
    streak: {
      longest: 12,
      longestStartDate: '2026-01-01',
      longestEndDate: '2026-01-12',
      current: 2,
      currentStartDate: '2026-01-06',
    },
  });

  mockedGetLanguageEvolution.mockResolvedValue({
    username: 'octocat',
    overallLanguageBytes: { TypeScript: 8000, Python: 2000 },
    favoriteLanguage: 'TypeScript',
    evolution: [
      { year: 2025, languageBytes: { TypeScript: 8000 }, topLanguage: 'TypeScript' },
      { year: 2026, languageBytes: { Python: 2000 }, topLanguage: 'Python' },
    ],
  });

  mockedGetSocialActivity.mockResolvedValue({
    username: 'octocat',
    pullRequests: { opened: 50, merged: 42 },
    issues: { opened: 20, closed: 15 },
  });

  mockedDetectFrameworksAcrossRepos.mockResolvedValue({
    perRepo: [
      { repo: 'repo-a', frameworks: ['React', 'Next.js'] },
      { repo: 'repo-b', frameworks: [] },
    ],
    frameworkCounts: { React: 1, 'Next.js': 1 },
    allFrameworks: ['React', 'Next.js'],
  });

  mockedGeneratePersonality.mockResolvedValue('You ship fast and rarely look back.');
}

describe('assembleWrappedSnapshot', () => {
  it('assembles a full snapshot from every data source', async () => {
    setUpHappyPathMocks();

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    expect(snapshot.username).toBe('octocat');
    expect(snapshot.year).toBe(2026);
    expect(snapshot.level.score).toBeGreaterThan(0);
    expect(snapshot.streak).toEqual({
      longest: 12,
      current: 2,
      longestStartDate: '2026-01-01',
      longestEndDate: '2026-01-12',
    });
    expect(snapshot.totalContributions).toBe(900);
    expect(snapshot.totalRepos).toBe(12);
    expect(snapshot.activityPattern.mostProductiveDay).toBe('Tuesday');
    expect(snapshot.activityPattern.weekdayBreakdown).toHaveLength(7);
    expect(snapshot.activityPattern.activeDays).toBe(1);
    expect(snapshot.activityPattern.activeDayPercent).toBe(50);
    expect(snapshot.activityPattern.monthlyBreakdown).toEqual([
      { month: '2026-01', label: 'Jan', totalContributions: 5 },
    ]);
    expect(snapshot.activityPattern.peakMonth).toEqual({
      month: '2026-01',
      label: 'Jan',
      totalContributions: 5,
    });
    expect(snapshot.activityPattern.quietestMonth).toEqual({
      month: '2026-01',
      label: 'Jan',
      totalContributions: 5,
    });
    expect(snapshot.topRepo).toEqual({
      name: 'repo-a',
      stars: 300,
      forks: 30,
      primaryLanguage: 'TypeScript',
      createdAt: '2023-05-01T00:00:00Z',
    });
    expect(snapshot.languages.favorite).toBe('TypeScript');
    expect(snapshot.languages.breakdown).toEqual({ TypeScript: 80, Python: 20 });
    expect(snapshot.languages.evolution).toEqual([
      { year: 2025, topLanguage: 'TypeScript' },
      { year: 2026, topLanguage: 'Python' },
    ]);
    expect(snapshot.heatmap).toHaveLength(2);
    expect(snapshot.social).toEqual({
      stars: 340,
      forks: 40,
      pullRequests: { opened: 50, merged: 42 },
      issues: { opened: 20, closed: 15 },
      starsPerRepo: 28.3,
      prMergeRate: 84,
      prMergeRateCapped: false,
    });
    expect(snapshot.frameworks).toEqual(['React', 'Next.js']);
    expect(snapshot.frameworkCounts).toEqual({ React: 1, 'Next.js': 1 });
    // 340 stars / 12 repos = 28.3; 42 merged / 50 opened = 84%
    expect(snapshot.social.starsPerRepo).toBe(28.3);
    expect(snapshot.social.prMergeRate).toBe(84);
    // 2026 is not a leap year: 365 days / 12 repos = 30.4
    expect(snapshot.buildingPace.daysPerRepo).toBe(30.4);
    // Earned from the happy-path mocks: 340 stars, 40 forks, 12 repos,
    // 2 languages, 2 frameworks, streak 12, 42 merged PRs, 900 contributions
    // -> first-star, first-fork, ten-repos (>=10), and ten-prs-merged (>=10) clear their thresholds.
    expect(snapshot.achievements.map((badge) => badge.id)).toEqual([
      'first-star',
      'first-fork',
      'ten-repos',
      'ten-prs-merged',
    ]);
    // setUpHappyPathMocks resolves the same value for every year, so
    // year-over-year growth is flat here — see the dedicated growth test
    // below for a case with an actual previous-year difference.
    expect(snapshot.growth.contributions).toEqual({
      current: 900,
      previous: 900,
      deltaAbsolute: 0,
      deltaPercent: 0,
    });
    expect(snapshot.funFacts.length).toBeGreaterThan(0);
    // #h17: highlight is always one of the actual fun facts, never a
    // fabricated string, and (with real facts present) never null.
    expect(snapshot.highlight).not.toBeNull();
    expect(snapshot.funFacts).toContain(snapshot.highlight);
    expect(snapshot.personality).toBe('You ship fast and rarely look back.');
    expect(() => new Date(snapshot.generatedAt).toISOString()).not.toThrow();
    // Timeline: the streak milestone was already wired to real data; the
    // top-repo-created milestone is now populated too (#h14/#h25).
    // accountCreatedAt/firstStar still aren't fetched (see the doc
    // comment on `timeline` in assemble-snapshot.ts).
    expect(snapshot.timeline).toEqual([
      {
        id: 'top-repo-created',
        date: '2023-05-01T00:00:00Z',
        label: 'Started repo-a',
        description: 'Your most-starred project was born.',
      },
      {
        id: 'longest-streak',
        date: '2026-01-01',
        label: '12-day streak began',
        description: 'Ran through Jan 12, 2026.',
      },
    ]);
  });

  it('omits the streak milestone from the timeline when there was no streak, but keeps top-repo-created', async () => {
    setUpHappyPathMocks();
    mockedGetContributionCalendarForYear.mockResolvedValueOnce({
      username: 'octocat',
      totalContributions: 900,
      heatmap: [{ date: '2026-01-06', count: 5 }],
      streak: { longest: 0, longestStartDate: null, longestEndDate: null, current: 0, currentStartDate: null },
    });

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    expect(snapshot.timeline.find((m) => m.id === 'longest-streak')).toBeUndefined();
    expect(snapshot.timeline.find((m) => m.id === 'top-repo-created')).toBeDefined();
  });

  it('carries the top repo into the timeline now that createdAt is populated (#h14/#h25)', async () => {
    setUpHappyPathMocks();
    mockedGetRepoLanguageStats.mockResolvedValueOnce({
      username: 'octocat',
      totalRepos: 1,
      totalStars: 300,
      totalForks: 30,
      languageBytes: { TypeScript: 8000 },
      languageBreakdown: [{ name: 'TypeScript', bytes: 8000, percent: 100, color: '#3178c6' }],
      favoriteLanguage: 'TypeScript',
      repos: [
        {
          name: 'repo-a',
          stars: 300,
          forks: 30,
          primaryLanguage: 'TypeScript',
          createdAt: '2026-04-10T00:00:00Z',
          pushedAt: '2026-06-01T00:00:00Z',
        },
      ],
    });

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    const milestone = snapshot.timeline.find((m) => m.id === 'top-repo-created');
    expect(milestone).toBeDefined();
    expect(milestone?.date).toBe('2026-04-10T00:00:00Z');
  });

  it('populates repoAge from classifyReposByAge (#h25)', async () => {
    setUpHappyPathMocks();
    mockedGetRepoLanguageStats.mockResolvedValueOnce({
      username: 'octocat',
      totalRepos: 3,
      totalStars: 300,
      totalForks: 30,
      languageBytes: { TypeScript: 8000 },
      languageBreakdown: [{ name: 'TypeScript', bytes: 8000, percent: 100, color: '#3178c6' }],
      favoriteLanguage: 'TypeScript',
      repos: [
        {
          name: 'fresh-repo',
          stars: 10,
          forks: 0,
          primaryLanguage: 'TypeScript',
          createdAt: '2026-03-01T00:00:00Z',
          pushedAt: '2026-03-01T00:00:00Z',
        },
        {
          name: 'old-and-active',
          stars: 200,
          forks: 20,
          primaryLanguage: 'TypeScript',
          createdAt: '2022-01-01T00:00:00Z',
          pushedAt: '2026-05-01T00:00:00Z',
        },
        {
          name: 'dormant',
          stars: 90,
          forks: 10,
          primaryLanguage: 'TypeScript',
          createdAt: '2019-01-01T00:00:00Z',
          pushedAt: '2023-01-01T00:00:00Z',
        },
      ],
    });

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    expect(snapshot.repoAge).toEqual({
      newRepoCount: 1,
      maintainedRepoCount: 1,
      newRepoNames: ['fresh-repo'],
      maintainedRepoNames: ['old-and-active'],
    });
  });

  it('only checks package.json for the top FRAMEWORK_DETECTION_REPO_LIMIT repos, not the whole profile', async () => {
    setUpHappyPathMocks();
    mockedGetRepoLanguageStats.mockResolvedValueOnce({
      username: 'octocat',
      totalRepos: 15,
      totalStars: 0,
      totalForks: 0,
      languageBytes: {},
      languageBreakdown: [],
      favoriteLanguage: null,
      repos: Array.from({ length: 15 }, (_, i) => ({
        name: `repo-${i}`,
        stars: 0,
        forks: 0,
        primaryLanguage: null,
        createdAt: '2024-01-01T00:00:00Z',
        pushedAt: '2026-01-01T00:00:00Z',
      })),
    });

    await assembleWrappedSnapshot('octocat', 2026);

    const lastCall = mockedDetectFrameworksAcrossRepos.mock.calls.at(-1)!;
    const [, repoNamesArg] = lastCall;
    expect(repoNamesArg).toHaveLength(10);
    expect(repoNamesArg).toEqual([
      'repo-0',
      'repo-1',
      'repo-2',
      'repo-3',
      'repo-4',
      'repo-5',
      'repo-6',
      'repo-7',
      'repo-8',
      'repo-9',
    ]);
  });

  it('passes computed stats (not raw call args) into the personality prompt', async () => {
    setUpHappyPathMocks();

    await assembleWrappedSnapshot('octocat', 2026);

    expect(mockedGeneratePersonality).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'Architect',
        longestStreak: 12,
        topLanguage: 'TypeScript',
        reposCreated: 12,
        starsEarned: 340,
      }),
    );
  });

  it('propagates a UserNotFoundError from the underlying GitHub queries', async () => {
    mockedGetRepoLanguageStats.mockRejectedValue(new UserNotFoundError('ghost'));
    mockedGetContributionCalendarForYear.mockRejectedValue(new UserNotFoundError('ghost'));
    mockedGetLanguageEvolution.mockRejectedValue(new UserNotFoundError('ghost'));
    mockedGetSocialActivity.mockRejectedValue(new UserNotFoundError('ghost'));

    await expect(assembleWrappedSnapshot('ghost', 2026)).rejects.toThrow(UserNotFoundError);
  });

  it('sets topRepo to null when the account has no public repos', async () => {
    setUpHappyPathMocks();
    mockedGetRepoLanguageStats.mockResolvedValueOnce({
      username: 'octocat',
      totalRepos: 0,
      totalStars: 0,
      totalForks: 0,
      languageBytes: {},
      languageBreakdown: [],
      favoriteLanguage: null,
      repos: [],
    });

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    expect(snapshot.topRepo).toBeNull();
    // 0 repos is a missing denominator, not a 0 stat.
    expect(snapshot.social.starsPerRepo).toBeNull();
    expect(snapshot.buildingPace.daysPerRepo).toBeNull();
  });

  it('sets prMergeRate to null when no PRs have been opened, not 0%', async () => {
    setUpHappyPathMocks();
    mockedGetSocialActivity.mockResolvedValueOnce({
      username: 'octocat',
      pullRequests: { opened: 0, merged: 0 },
      issues: { opened: 0, closed: 0 },
    });

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    expect(snapshot.social.prMergeRate).toBeNull();
  });

  it('keeps the first repo on a star-count tie for topRepo', async () => {
    setUpHappyPathMocks();
    mockedGetRepoLanguageStats.mockResolvedValueOnce({
      username: 'octocat',
      totalRepos: 2,
      totalStars: 100,
      totalForks: 0,
      languageBytes: {},
      languageBreakdown: [],
      favoriteLanguage: null,
      repos: [
        {
          name: 'repo-first',
          stars: 50,
          forks: 0,
          primaryLanguage: null,
          createdAt: '2024-01-01T00:00:00Z',
          pushedAt: '2026-01-01T00:00:00Z',
        },
        {
          name: 'repo-second',
          stars: 50,
          forks: 0,
          primaryLanguage: null,
          createdAt: '2024-01-01T00:00:00Z',
          pushedAt: '2026-01-01T00:00:00Z',
        },
      ],
    });

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    expect(snapshot.topRepo?.name).toBe('repo-first');
  });

  it('computes year-over-year contribution growth from a second, previous-year calendar query', async () => {
    setUpHappyPathMocks();
    mockedGetContributionCalendarForYear.mockImplementation(async (_username, year) => ({
      username: 'octocat',
      totalContributions: year === 2026 ? 900 : 600,
      heatmap: [{ date: `${year}-01-06`, count: 5 }],
      streak: {
        longest: 12,
        longestStartDate: `${year}-01-01`,
        longestEndDate: `${year}-01-12`,
        current: 2,
        currentStartDate: `${year}-01-06`,
      },
    }));

    const snapshot = await assembleWrappedSnapshot('octocat', 2026);

    // (900 - 600) / 600 = 50%
    expect(snapshot.growth.contributions).toEqual({
      current: 900,
      previous: 600,
      deltaAbsolute: 300,
      deltaPercent: 50,
    });
    // The current-year fields (streak, heatmap, etc.) still come from the
    // *current*-year call, not the previous-year one used for growth.
    expect(snapshot.totalContributions).toBe(900);
  });

  it('produces the same highlight across two calls for the same user on the same day', async () => {
    setUpHappyPathMocks();

    const first = await assembleWrappedSnapshot('octocat', 2026);
    const second = await assembleWrappedSnapshot('octocat', 2026);

    expect(first.highlight).toBe(second.highlight);
  });

  it('queries the previous calendar year (year - 1), not some other offset', async () => {
    setUpHappyPathMocks();

    await assembleWrappedSnapshot('octocat', 2026);

    const years = mockedGetContributionCalendarForYear.mock.calls.map(([, y]) => y);
    expect(years).toContain(2026);
    expect(years).toContain(2025);
  });
});
