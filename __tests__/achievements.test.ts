import { describe, expect, it } from 'vitest';
import { generateAchievements, type AchievementInput } from '@/lib/facts/achievements';

/** Every condition false — the baseline nobody earns anything from. */
function baseInput(overrides: Partial<AchievementInput> = {}): AchievementInput {
  return {
    longestStreak: 0,
    totalContributions: 0,
    languageCount: 0,
    totalRepos: 0,
    totalStars: 0,
    totalForks: 0,
    pullRequestsMerged: 0,
    frameworkCount: 0,
    ...overrides,
  };
}

function idsOf(input: AchievementInput): string[] {
  return generateAchievements(input).map((badge) => badge.id);
}

describe('generateAchievements', () => {
  it('returns no badges when nothing has been earned', () => {
    expect(generateAchievements(baseInput())).toEqual([]);
  });

  it('awards first-star once totalStars is at least 1', () => {
    expect(idsOf(baseInput({ totalStars: 0 }))).not.toContain('first-star');
    expect(idsOf(baseInput({ totalStars: 1 }))).toContain('first-star');
  });

  it('awards first-fork once totalForks is at least 1', () => {
    expect(idsOf(baseInput({ totalForks: 0 }))).not.toContain('first-fork');
    expect(idsOf(baseInput({ totalForks: 1 }))).toContain('first-fork');
  });

  it('awards ten-repos at 10+ repos, not below', () => {
    expect(idsOf(baseInput({ totalRepos: 9 }))).not.toContain('ten-repos');
    expect(idsOf(baseInput({ totalRepos: 10 }))).toContain('ten-repos');
  });

  it('awards five-languages at 5+ languages, not below', () => {
    expect(idsOf(baseInput({ languageCount: 4 }))).not.toContain('five-languages');
    expect(idsOf(baseInput({ languageCount: 5 }))).toContain('five-languages');
  });

  it('awards five-frameworks at 5+ frameworks, not below', () => {
    expect(idsOf(baseInput({ frameworkCount: 4 }))).not.toContain('five-frameworks');
    expect(idsOf(baseInput({ frameworkCount: 5 }))).toContain('five-frameworks');
  });

  it('awards thirty-day-streak at a 30+ day streak, not below', () => {
    expect(idsOf(baseInput({ longestStreak: 29 }))).not.toContain('thirty-day-streak');
    expect(idsOf(baseInput({ longestStreak: 30 }))).toContain('thirty-day-streak');
  });

  it('awards ten-prs-merged at 10+ merged PRs, not below', () => {
    expect(idsOf(baseInput({ pullRequestsMerged: 9 }))).not.toContain('ten-prs-merged');
    expect(idsOf(baseInput({ pullRequestsMerged: 10 }))).toContain('ten-prs-merged');
  });

  it('awards thousand-contributions at 1,000+ contributions, not below', () => {
    expect(idsOf(baseInput({ totalContributions: 999 }))).not.toContain('thousand-contributions');
    expect(idsOf(baseInput({ totalContributions: 1000 }))).toContain('thousand-contributions');
  });

  it('only returns badges that were actually earned, even when several conditions are met', () => {
    const input = baseInput({
      totalStars: 5,
      totalForks: 0,
      totalRepos: 12,
      languageCount: 2,
      frameworkCount: 0,
      longestStreak: 30,
      pullRequestsMerged: 0,
      totalContributions: 0,
    });

    expect(idsOf(input)).toEqual(['first-star', 'ten-repos', 'thirty-day-streak']);
  });

  it('awards every badge when every condition is comfortably exceeded', () => {
    const input = baseInput({
      longestStreak: 100,
      totalContributions: 5000,
      languageCount: 10,
      totalRepos: 50,
      totalStars: 500,
      totalForks: 50,
      pullRequestsMerged: 200,
      frameworkCount: 8,
    });

    expect(idsOf(input)).toEqual([
      'first-star',
      'first-fork',
      'ten-repos',
      'five-languages',
      'five-frameworks',
      'thirty-day-streak',
      'ten-prs-merged',
      'thousand-contributions',
    ]);
  });
});
