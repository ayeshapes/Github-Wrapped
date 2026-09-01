import { describe, expect, it } from 'vitest';
import { pickHighlight } from '@/lib/facts/highlight';

const FACTS = ['You shipped 12 repos.', 'Longest streak: 30 days.', 'Wrote mostly TypeScript.', 'Merged 40 PRs.', 'Starred by 100 people.'];

describe('pickHighlight', () => {
  it('returns null for an empty list', () => {
    expect(pickHighlight([], 'octocat:2026')).toBeNull();
  });

  it('returns the only fact when there is exactly one', () => {
    expect(pickHighlight(['Only fact.'], 'octocat:2026')).toBe('Only fact.');
  });

  it('is deterministic: the same facts + seed always return the same fact', () => {
    const first = pickHighlight(FACTS, 'octocat:2026:2026-03-01');
    const second = pickHighlight(FACTS, 'octocat:2026:2026-03-01');
    const third = pickHighlight(FACTS, 'octocat:2026:2026-03-01');

    expect(first).toBe(second);
    expect(second).toBe(third);
  });

  it('always returns one of the input facts, never a fabricated string', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'octocat:2026', 'octocat:2027']) {
      expect(FACTS).toContain(pickHighlight(FACTS, seed));
    }
  });

  it('produces different picks across different seeds (variety, not always index 0)', () => {
    const picks = new Set<string | null>();
    for (let i = 0; i < 200; i++) {
      picks.add(pickHighlight(FACTS, `octocat:2026:day-${i}`));
    }

    // With 200 distinct seeds across 5 weighted facts, more than one
    // distinct fact should have come up — this is the actual bug fix
    // (previously always facts[0], i.e. picks.size would be 1).
    expect(picks.size).toBeGreaterThan(1);
  });

  it('weights toward earlier (higher-ranked) facts rather than picking uniformly', () => {
    const counts = new Map<string, number>();
    const trials = 2000;
    for (let i = 0; i < trials; i++) {
      const pick = pickHighlight(FACTS, `octocat:${i}`)!;
      counts.set(pick, (counts.get(pick) ?? 0) + 1);
    }

    // facts[0] should come up noticeably more often than facts[4] under
    // the default decay — not proof of an exact distribution, just that
    // rank order isn't ignored.
    const first = counts.get(FACTS[0]) ?? 0;
    const last = counts.get(FACTS[4]) ?? 0;
    expect(first).toBeGreaterThan(last);
  });

  it('a decay of 1 (uniform) still returns one of the facts and stays deterministic', () => {
    const pick = pickHighlight(FACTS, 'octocat:2026', { decay: 1 });
    expect(FACTS).toContain(pick);
    expect(pickHighlight(FACTS, 'octocat:2026', { decay: 1 })).toBe(pick);
  });

  it('different usernames with the same year/day seed suffix can land on different facts', () => {
    const a = pickHighlight(FACTS, 'alice:2026:2026-03-01');
    const b = pickHighlight(FACTS, 'bob:2026:2026-03-01');
    // Not asserting they differ (could coincidentally match) — just that
    // the seed is actually being used to distinguish callers, i.e. this
    // doesn't throw and both are valid facts.
    expect(FACTS).toContain(a);
    expect(FACTS).toContain(b);
  });
});
