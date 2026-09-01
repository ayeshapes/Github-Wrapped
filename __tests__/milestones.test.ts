import { describe, expect, it } from 'vitest';
import { generateTimeline, type MilestoneInput } from '@/lib/facts/milestones';

function input(overrides: Partial<MilestoneInput> = {}): MilestoneInput {
  return {
    accountCreatedAt: null,
    topRepo: null,
    firstStar: null,
    streak: { longest: 0, longestStartDate: null, longestEndDate: null },
    ...overrides,
  };
}

describe('generateTimeline', () => {
  it('returns an empty timeline when no milestone data is available at all', () => {
    expect(generateTimeline(input())).toEqual([]);
  });

  it('includes the longest-streak milestone using only data already available today', () => {
    const timeline = generateTimeline(
      input({
        streak: { longest: 12, longestStartDate: '2026-01-01T00:00:00Z', longestEndDate: '2026-01-12T00:00:00Z' },
      }),
    );

    expect(timeline).toEqual([
      {
        id: 'longest-streak',
        date: '2026-01-01T00:00:00Z',
        label: '12-day streak began',
        description: 'Ran through Jan 12, 2026.',
      },
    ]);
  });

  it('omits the streak milestone when there was no streak', () => {
    const timeline = generateTimeline(
      input({ streak: { longest: 0, longestStartDate: null, longestEndDate: null } }),
    );

    expect(timeline).toEqual([]);
  });

  it('omits the streak milestone when longest > 0 but the start date is missing', () => {
    // Defensive case: shouldn't happen from real calendar data, but the
    // module should degrade gracefully rather than emit a broken date.
    const timeline = generateTimeline(
      input({ streak: { longest: 12, longestStartDate: null, longestEndDate: null } }),
    );

    expect(timeline).toEqual([]);
  });

  it('omits the top-repo-created milestone until createdAt is populated (#h14 gap)', () => {
    const timeline = generateTimeline(input({ topRepo: { name: 'my-repo', createdAt: null } }));

    expect(timeline).toEqual([]);
  });

  it('includes the top-repo-created milestone once createdAt is available', () => {
    const timeline = generateTimeline(
      input({ topRepo: { name: 'my-repo', createdAt: '2022-03-15T00:00:00Z' } }),
    );

    expect(timeline).toEqual([
      {
        id: 'top-repo-created',
        date: '2022-03-15T00:00:00Z',
        label: 'Started my-repo',
        description: 'Your most-starred project was born.',
      },
    ]);
  });

  it('includes the first-star milestone once fetched', () => {
    const timeline = generateTimeline(
      input({ firstStar: { repoName: 'my-repo', starredAt: '2022-04-01T00:00:00Z' } }),
    );

    expect(timeline).toEqual([
      {
        id: 'first-star',
        date: '2022-04-01T00:00:00Z',
        label: 'First star',
        description: 'my-repo earned its first star.',
      },
    ]);
  });

  it('includes the account-created milestone once fetched', () => {
    const timeline = generateTimeline(input({ accountCreatedAt: '2018-06-01T00:00:00Z' }));

    expect(timeline).toEqual([
      {
        id: 'account-created',
        date: '2018-06-01T00:00:00Z',
        label: 'Joined GitHub',
        description: 'Where the story starts.',
      },
    ]);
  });

  it('sorts every populated milestone chronologically, oldest first', () => {
    const timeline = generateTimeline(
      input({
        accountCreatedAt: '2018-06-01T00:00:00Z',
        topRepo: { name: 'my-repo', createdAt: '2022-03-15T00:00:00Z' },
        firstStar: { repoName: 'my-repo', starredAt: '2022-04-01T00:00:00Z' },
        streak: { longest: 12, longestStartDate: '2026-01-01T00:00:00Z', longestEndDate: '2026-01-12T00:00:00Z' },
      }),
    );

    expect(timeline.map((m) => m.id)).toEqual([
      'account-created',
      'top-repo-created',
      'first-star',
      'longest-streak',
    ]);
  });

  it('ignores an unparsable date rather than throwing or emitting "Invalid Date"', () => {
    const timeline = generateTimeline(input({ accountCreatedAt: 'not-a-real-date' }));

    expect(timeline).toEqual([]);
  });
});
