import { describe, expect, it } from 'vitest';
import {
  computeImpactMetrics,
  formatStarsPerRepoCaption,
  formatPrMergeRateCaption,
} from '@/lib/level/impact-metrics';

describe('computeImpactMetrics', () => {
  it('computes stars per repo to one decimal place', () => {
    const result = computeImpactMetrics({
      totalStars: 340,
      totalRepos: 12,
      pullRequestsOpened: 50,
      pullRequestsMerged: 42,
    });

    expect(result.starsPerRepo).toBe(28.3);
  });

  it('computes PR merge rate as a whole-number percent', () => {
    const result = computeImpactMetrics({
      totalStars: 0,
      totalRepos: 1,
      pullRequestsOpened: 3,
      pullRequestsMerged: 1,
    });

    // 1/3 = 33.33...% -> rounds to 33
    expect(result.prMergeRate).toBe(33);
    expect(result.prMergeRateCapped).toBe(false);
  });

  it('returns null starsPerRepo with zero repos, instead of 0', () => {
    const result = computeImpactMetrics({
      totalStars: 0,
      totalRepos: 0,
      pullRequestsOpened: 0,
      pullRequestsMerged: 0,
    });

    expect(result.starsPerRepo).toBeNull();
  });

  it('returns null prMergeRate with zero opened PRs, instead of 0%', () => {
    const result = computeImpactMetrics({
      totalStars: 10,
      totalRepos: 2,
      pullRequestsOpened: 0,
      pullRequestsMerged: 0,
    });

    expect(result.prMergeRate).toBeNull();
    expect(result.prMergeRateCapped).toBe(false);
  });

  it('handles a 100% merge rate without capping', () => {
    const result = computeImpactMetrics({
      totalStars: 0,
      totalRepos: 1,
      pullRequestsOpened: 5,
      pullRequestsMerged: 5,
    });

    expect(result.prMergeRate).toBe(100);
    expect(result.prMergeRateCapped).toBe(false);
  });

  it('#h22: clamps a merge rate over 100% (year-boundary carryover PRs) to 100', () => {
    // e.g. several PRs opened in the prior year got merged during this
    // one, on top of this year's own opened/merged PRs — a legitimate
    // outcome of `opened` and `merged` being independently year-scoped.
    const result = computeImpactMetrics({
      totalStars: 0,
      totalRepos: 1,
      pullRequestsOpened: 10,
      pullRequestsMerged: 14,
    });

    expect(result.prMergeRate).toBe(100);
    expect(result.prMergeRateCapped).toBe(true);
  });
});

describe('formatPrMergeRateCaption', () => {
  it('returns null when the rate was not capped', () => {
    expect(formatPrMergeRateCaption(false)).toBeNull();
  });

  it('returns a caveat explaining the cap when it was applied', () => {
    const caption = formatPrMergeRateCaption(true);
    expect(caption).not.toBeNull();
    expect(caption).toContain('100%');
  });
});

describe('formatStarsPerRepoCaption', () => {
  it('pluralizes "repos" for counts other than one', () => {
    expect(formatStarsPerRepoCaption(12)).toBe('stars per repo, across 12 repos');
    expect(formatStarsPerRepoCaption(0)).toBe('stars per repo, across 0 repos');
  });

  it('keeps "repo" singular for exactly one', () => {
    expect(formatStarsPerRepoCaption(1)).toBe('stars per repo, across 1 repo');
  });
});
