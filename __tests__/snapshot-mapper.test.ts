import { describe, expect, it } from 'vitest';
import { toShareCardData } from '@/lib/og/snapshot-mapper';

describe('toShareCardData', () => {
  it('maps a full snapshot straight across', () => {
    const data = toShareCardData({
      username: 'octocat',
      level: { tier: 'Architect', score: 62 },
      streak: { longest: 47, current: 3 },
      languages: { favorite: 'TypeScript' },
      social: { stars: 1289 },
      heatmap: [{ date: '2026-01-01', count: 3 }],
      personality: 'You start 10 side projects before breakfast.',
    });

    expect(data).toEqual({
      username: 'octocat',
      avatarUrl: undefined,
      tier: 'Architect',
      score: 62,
      topLanguage: 'TypeScript',
      longestStreak: 47,
      starsEarned: 1289,
      totalContributions: undefined,
      growthPercent: undefined,
      languageBreakdown: undefined,
      personality: 'You start 10 side projects before breakfast.',
      heatmap: [{ date: '2026-01-01', count: 3 }],
    });
  });

  it('maps totalContributions, growth, and a sorted top-3 language breakdown', () => {
    const data = toShareCardData({
      username: 'octocat',
      totalContributions: 3412,
      growth: { contributions: { deltaPercent: 18 } },
      languages: {
        favorite: 'JavaScript',
        breakdown: { JavaScript: 52.4, TypeScript: 31.1, Python: 16.5, Shell: 0 },
      },
    });

    expect(data.totalContributions).toBe(3412);
    expect(data.growthPercent).toBe(18);
    expect(data.languageBreakdown).toEqual([
      { name: 'JavaScript', percent: 52 },
      { name: 'TypeScript', percent: 31 },
      { name: 'Python', percent: 17 },
    ]);
  });

  it('omits languageBreakdown rather than returning an empty array when there is nothing to show', () => {
    expect(toShareCardData({ username: 'a' }).languageBreakdown).toBeUndefined();
    expect(toShareCardData({ username: 'a', languages: { breakdown: {} } }).languageBreakdown).toBeUndefined();
  });

  it('treats a null deltaPercent (no prior-year baseline) as no growth stat', () => {
    const data = toShareCardData({
      username: 'a',
      growth: { contributions: { deltaPercent: null } },
    });
    expect(data.growthPercent).toBeUndefined();
  });

  it('derives the tier from score when the tier string is missing or invalid', () => {
    expect(toShareCardData({ username: 'a', level: { score: 90 } }).tier).toBe(
      'Open Source Wizard',
    );
    expect(toShareCardData({ username: 'a', level: { tier: 'Legendary', score: 10 } }).tier).toBe(
      'Rookie',
    );
  });

  it('falls back to a placeholder personality line when none is present', () => {
    const data = toShareCardData({ username: 'freshaccount' });
    expect(data.personality.length).toBeGreaterThan(0);
  });

  it('defaults heatmap to an empty array rather than undefined', () => {
    expect(toShareCardData({ username: 'a' }).heatmap).toEqual([]);
  });

  it('treats a whitespace-only personality as missing', () => {
    const data = toShareCardData({ username: 'a', personality: '   ' });
    expect(data.personality.trim().length).toBeGreaterThan(0);
    expect(data.personality).not.toBe('   ');
  });
});
