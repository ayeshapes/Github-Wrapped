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
      personality: 'You start 10 side projects before breakfast.',
      heatmap: [{ date: '2026-01-01', count: 3 }],
    });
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
