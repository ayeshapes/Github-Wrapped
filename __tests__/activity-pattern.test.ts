import { describe, expect, it } from 'vitest';
import { bucketByWeekday, getMostProductiveDay } from '@/lib/github/activity-pattern';
import type { HeatmapDay } from '@/lib/github/heatmap-formatter';

function day(date: string, count: number): HeatmapDay {
  return { date, count };
}

describe('bucketByWeekday', () => {
  it('always returns all 7 weekdays, zero-filled where there is no data', () => {
    const buckets = bucketByWeekday([]);
    expect(buckets).toHaveLength(7);
    expect(buckets.every((b) => b.totalContributions === 0)).toBe(true);
  });

  it('sums counts per weekday across multiple weeks', () => {
    // 2026-01-06 is a Tuesday (UTC); 2026-01-13 is the following Tuesday.
    const heatmap = [day('2026-01-06', 5), day('2026-01-07', 1), day('2026-01-13', 3)];

    const buckets = bucketByWeekday(heatmap);
    const tuesday = buckets.find((b) => b.day === 'Tuesday')!;
    const wednesday = buckets.find((b) => b.day === 'Wednesday')!;

    expect(tuesday.totalContributions).toBe(8);
    expect(wednesday.totalContributions).toBe(1);
  });

  it('sorts descending by total, with stable ordering (Sun..Sat) on ties', () => {
    const buckets = bucketByWeekday([]);
    expect(buckets.map((b) => b.day)).toEqual([
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ]);
  });
});

describe('getMostProductiveDay', () => {
  it('returns null for an empty heatmap', () => {
    expect(getMostProductiveDay([])).toBeNull();
  });

  it('returns null when every day has zero contributions', () => {
    const heatmap = [day('2026-01-06', 0), day('2026-01-07', 0)];
    expect(getMostProductiveDay(heatmap)).toBeNull();
  });

  it('picks the weekday with the highest total across the whole range', () => {
    // 2026-01-06, 01-13, 01-20 are all Tuesdays (UTC).
    const heatmap = [
      day('2026-01-06', 5),
      day('2026-01-07', 1),
      day('2026-01-13', 4),
      day('2026-01-14', 2),
      day('2026-01-20', 2),
    ];

    expect(getMostProductiveDay(heatmap)).toBe('Tuesday');
  });

  it('derives weekday from date at UTC midnight, matching heatmap-grid.ts conventions', () => {
    // 2026-01-01 is a Thursday in UTC.
    expect(getMostProductiveDay([day('2026-01-01', 1)])).toBe('Thursday');
  });
});
