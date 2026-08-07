import { describe, expect, it } from 'vitest';
import { generateFunFacts, FUN_FACT_TEMPLATES } from '@/lib/facts/fun-facts-generator';

describe('generateFunFacts', () => {
  it('fills in a repo-count fact from stats', () => {
    const facts = generateFunFacts({ totalRepos: 53 });
    expect(facts).toContain('You created 53 repositories.');
  });

  it('uses singular phrasing for a count of 1', () => {
    const facts = generateFunFacts({ totalRepos: 1, totalForks: 1 });
    expect(facts).toContain('You created 1 repository.');
    expect(facts).toContain('People forked your repos 1 time.');
  });

  it('skips templates whose fields are absent', () => {
    const facts = generateFunFacts({ totalRepos: 5 });
    expect(facts.some((f) => f.includes('star'))).toBe(false);
  });

  it('skips zero-value fields (not just missing ones)', () => {
    const facts = generateFunFacts({ totalRepos: 5, totalStars: 0 });
    expect(facts.some((f) => f.includes('star'))).toBe(false);
  });

  it('joins a frameworks list with commas and "and"', () => {
    const facts = generateFunFacts({ frameworks: ['React', 'Next.js', 'Tailwind CSS'] });
    expect(facts).toContain('You built with React, Next.js and Tailwind CSS.');
  });

  it('handles a single framework without an "and"', () => {
    const facts = generateFunFacts({ frameworks: ['React'] });
    expect(facts).toContain('You built with React.');
  });

  it('respects maxFacts', () => {
    const facts = generateFunFacts(
      { totalRepos: 10, totalStars: 20, totalForks: 5, favoriteLanguage: 'TypeScript' },
      2,
    );
    expect(facts).toHaveLength(2);
  });

  it('returns an empty array when no template applies', () => {
    expect(generateFunFacts({})).toEqual([]);
  });

  it('does not fire the streak fact below the 3-day threshold', () => {
    const facts = generateFunFacts({ longestStreak: 2 });
    expect(facts.some((f) => f.includes('streak'))).toBe(false);
  });

  it('every declared template has a unique id', () => {
    const ids = FUN_FACT_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
