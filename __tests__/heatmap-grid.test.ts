import { describe, expect, it } from 'vitest';
import {
  groupIntoWeeks,
  takeRecentWeeks,
  intensityLevel,
  maxCountInWeeks,
  INTENSITY_LEVELS,
} from '@/lib/og/heatmap-grid';
import type { HeatmapDay } from '@/lib/github/heatmap-formatter';

describe('groupIntoWeeks', () => {
  it('returns an empty array for no data', () => {
    expect(groupIntoWeeks([])).toEqual([]);
  });

  it('pads the first week so day-of-week columns stay aligned', () => {
    // 2026-01-01 is a Thursday (weekday index 4), so the Sunday-start
    // week it belongs to needs 4 null slots before it.
    const days: HeatmapDay[] = [{ date: '2026-01-01', count: 5 }];
    const weeks = groupIntoWeeks(days);

    expect(weeks).toHaveLength(1);
    expect(weeks[0]).toHaveLength(7);
    expect(weeks[0].slice(0, 4)).toEqual([null, null, null, null]);
    expect(weeks[0][4]).toEqual({ date: '2026-01-01', count: 5 });
  });

  it('spans multiple weeks and preserves gaps as null (no-contribution days)', () => {
    const days: HeatmapDay[] = [
      { date: '2026-01-04', count: 2 }, // Sunday
      { date: '2026-01-12', count: 7 }, // following Monday, 8 days later
    ];
    const weeks = groupIntoWeeks(days);

    expect(weeks.length).toBeGreaterThanOrEqual(2);
    expect(weeks[0][0]).toEqual({ date: '2026-01-04', count: 2 });
    const flat = weeks.flat().filter(Boolean);
    expect(flat).toHaveLength(2);
  });

  it('every week is exactly 7 slots long', () => {
    const days: HeatmapDay[] = [
      { date: '2026-03-01', count: 1 },
      { date: '2026-03-15', count: 3 },
    ];
    for (const week of groupIntoWeeks(days)) {
      expect(week).toHaveLength(7);
    }
  });
});

describe('takeRecentWeeks', () => {
  const weeks = Array.from({ length: 30 }, (_, i) => [
    { date: `week-${i}`, count: i },
  ]) as unknown as ReturnType<typeof groupIntoWeeks>;

  it('keeps only the last N weeks', () => {
    const recent = takeRecentWeeks(weeks, 5);
    expect(recent).toHaveLength(5);
    expect(recent[recent.length - 1]).toEqual(weeks[weeks.length - 1]);
  });

  it('returns everything if there are fewer weeks than requested', () => {
    expect(takeRecentWeeks(weeks.slice(0, 3), 20)).toHaveLength(3);
  });

  it('returns an empty array for a non-positive count', () => {
    expect(takeRecentWeeks(weeks, 0)).toEqual([]);
  });
});

describe('intensityLevel', () => {
  it('is always level 0 for a zero count', () => {
    expect(intensityLevel(0, 10)).toBe(0);
  });

  it('is always level 0 when there is no max to scale against', () => {
    expect(intensityLevel(5, 0)).toBe(0);
  });

  it('maps the max count itself to the top level', () => {
    expect(intensityLevel(10, 10)).toBe(INTENSITY_LEVELS);
  });

  it('spreads intermediate counts across the levels rather than collapsing to one', () => {
    const levels = [1, 2, 3, 4, 5].map((c) => intensityLevel(c, 8));
    expect(new Set(levels).size).toBeGreaterThan(1);
    for (const level of levels) {
      expect(level).toBeGreaterThanOrEqual(1);
      expect(level).toBeLessThanOrEqual(INTENSITY_LEVELS);
    }
  });
});

describe('maxCountInWeeks', () => {
  it('ignores null padding slots', () => {
    const weeks = groupIntoWeeks([{ date: '2026-01-01', count: 9 }]);
    expect(maxCountInWeeks(weeks)).toBe(9);
  });

  it('returns 0 for an empty grid', () => {
    expect(maxCountInWeeks([])).toBe(0);
  });
});
