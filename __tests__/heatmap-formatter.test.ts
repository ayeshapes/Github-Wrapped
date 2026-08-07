import { describe, expect, it } from 'vitest';
import { formatHeatmap } from '@/lib/github/heatmap-formatter';

describe('formatHeatmap', () => {
  it('flattens weeks into a single sorted array of {date, count}', () => {
    const weeks = [
      { contributionDays: [{ date: '2026-01-02', contributionCount: 3 }] },
      {
        contributionDays: [
          { date: '2026-01-01', contributionCount: 1 },
          { date: '2026-01-03', contributionCount: 0 },
        ],
      },
    ];

    expect(formatHeatmap(weeks)).toEqual([
      { date: '2026-01-01', count: 1 },
      { date: '2026-01-02', count: 3 },
      { date: '2026-01-03', count: 0 },
    ]);
  });

  it('renames contributionCount to count', () => {
    const weeks = [{ contributionDays: [{ date: '2026-06-15', contributionCount: 7 }] }];
    expect(formatHeatmap(weeks)).toEqual([{ date: '2026-06-15', count: 7 }]);
  });

  it('returns an empty array for an empty calendar', () => {
    expect(formatHeatmap([])).toEqual([]);
  });

  it('drops days with a missing date rather than throwing', () => {
    const weeks = [
      {
        contributionDays: [
          { date: '', contributionCount: 5 },
          { date: '2026-03-01', contributionCount: 2 },
        ],
      },
    ];
    expect(formatHeatmap(weeks)).toEqual([{ date: '2026-03-01', count: 2 }]);
  });
});
