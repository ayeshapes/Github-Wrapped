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
      { name: 'repo-a', stars: 300, forks: 30, primaryLanguage: 'TypeScript' },
      { name: 'repo-b', stars: 40, forks: 10, primaryLanguage: 'Python' },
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
    expect(snapshot.streak).toEqual({ longest: 12, current: 2 });
    expect(snapshot.activityPattern.mostProductiveDay).toBe('Tuesday');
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
    });
    expect(snapshot.frameworks).toEqual(['React', 'Next.js']);
    expect(snapshot.funFacts.length).toBeGreaterThan(0);
    expect(snapshot.personality).toBe('You ship fast and rarely look back.');
    expect(() => new Date(snapshot.generatedAt).toISOString()).not.toThrow();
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
});
