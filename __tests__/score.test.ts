import { describe, expect, it } from 'vitest';
import { computeDeveloperLevel } from '@/lib/level/score';

describe('computeDeveloperLevel', () => {
  it('returns a 0 score and Rookie tier for a completely empty account', () => {
    const result = computeDeveloperLevel({
      totalContributions: 0,
      totalRepos: 0,
      totalStars: 0,
    });

    expect(result.score).toBe(0);
    expect(result.tier).toBe('Rookie');
  });

  it('treats negative inputs the same as zero rather than going negative', () => {
    const result = computeDeveloperLevel({
      totalContributions: -100,
      totalRepos: -5,
      totalStars: -1,
    });

    expect(result.score).toBe(0);
    expect(result.tier).toBe('Rookie');
  });

  it('defaults pullRequestsMerged to 0 when omitted', () => {
    const withoutPRs = computeDeveloperLevel({
      totalContributions: 500,
      totalRepos: 10,
      totalStars: 50,
    });
    const withZeroPRs = computeDeveloperLevel({
      totalContributions: 500,
      totalRepos: 10,
      totalStars: 50,
      pullRequestsMerged: 0,
    });

    expect(withoutPRs.score).toBe(withZeroPRs.score);
  });

  it('increases monotonically as each individual factor increases', () => {
    const base = computeDeveloperLevel({ totalContributions: 100, totalRepos: 5, totalStars: 10 });

    const moreContributions = computeDeveloperLevel({
      totalContributions: 1000,
      totalRepos: 5,
      totalStars: 10,
    });
    const moreRepos = computeDeveloperLevel({
      totalContributions: 100,
      totalRepos: 20,
      totalStars: 10,
    });
    const moreStars = computeDeveloperLevel({
      totalContributions: 100,
      totalRepos: 5,
      totalStars: 500,
    });
    const withPRs = computeDeveloperLevel({
      totalContributions: 100,
      totalRepos: 5,
      totalStars: 10,
      pullRequestsMerged: 50,
    });

    expect(moreContributions.score).toBeGreaterThan(base.score);
    expect(moreRepos.score).toBeGreaterThan(base.score);
    expect(moreStars.score).toBeGreaterThan(base.score);
    expect(withPRs.score).toBeGreaterThan(base.score);
  });

  it('never exceeds 100 even for maxed-out or extreme inputs', () => {
    const result = computeDeveloperLevel({
      totalContributions: 1_000_000,
      totalRepos: 10_000,
      totalStars: 1_000_000,
      pullRequestsMerged: 100_000,
    });

    expect(result.score).toBe(100);
    expect(result.tier).toBe('Open Source Wizard');
  });

  it('reaches exactly 100 when every factor hits its full-marks threshold', () => {
    const result = computeDeveloperLevel({
      totalContributions: 1500,
      totalRepos: 30,
      totalStars: 2000,
      pullRequestsMerged: 100,
    });

    expect(result.score).toBe(100);
  });

  it('log-scales stars so a single viral repo does not dominate the score', () => {
    const modestStars = computeDeveloperLevel({
      totalContributions: 0,
      totalRepos: 0,
      totalStars: 20,
    });
    const tenXStars = computeDeveloperLevel({
      totalContributions: 0,
      totalRepos: 0,
      totalStars: 200,
    });

    // A 10x jump in stars should not translate into a 10x jump in score.
    expect(tenXStars.score).toBeGreaterThan(modestStars.score);
    expect(tenXStars.score).toBeLessThan(modestStars.score * 10);
  });

  it('derives the tier from the computed score via tierFromScore, staying consistent with docs §12 boundaries', () => {
    // Contributions-only input tuned to land in the Builder range (21-45).
    const result = computeDeveloperLevel({ totalContributions: 900, totalRepos: 0, totalStars: 0 });

    expect(result.score).toBeGreaterThanOrEqual(21);
    expect(result.score).toBeLessThanOrEqual(45);
    expect(result.tier).toBe('Builder');
  });
});
