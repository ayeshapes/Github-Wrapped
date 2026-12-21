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

  it('drops days dated after today, since a full-year query for an in-progress year includes not-yet-happened days', () => {
    const realDate = Date;
    // Freeze "today" at 2026-08-12 for this test.
    global.Date = class extends realDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) {
          super(Date.UTC(2026, 7, 12)); // August 12, 2026 UTC
        } else {
          // @ts-expect-error — forwarding varargs to the real Date constructor
          super(...args);
        }
      }
    } as DateConstructor;

    try {
      const weeks = [
        {
          contributionDays: [
            { date: '2026-08-10', contributionCount: 4 },
            { date: '2026-08-12', contributionCount: 2 }, // today — should be kept
            { date: '2026-08-13', contributionCount: 0 }, // tomorrow — future, dropped
            { date: '2026-12-31', contributionCount: 0 }, // end of a full-year query — dropped
          ],
        },
      ];

      expect(formatHeatmap(weeks)).toEqual([
        { date: '2026-08-10', count: 4 },
        { date: '2026-08-12', count: 2 },
      ]);
    } finally {
      global.Date = realDate;
    }
  });
});
