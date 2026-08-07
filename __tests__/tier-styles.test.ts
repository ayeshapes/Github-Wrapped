import { describe, expect, it } from 'vitest';
import { TIER_STYLES, getTierStyle, tierFromScore } from '@/lib/og/tier-styles';

describe('tierFromScore', () => {
  it('matches each boundary from docs §12 exactly', () => {
    expect(tierFromScore(0)).toBe('Rookie');
    expect(tierFromScore(20)).toBe('Rookie');
    expect(tierFromScore(21)).toBe('Builder');
    expect(tierFromScore(45)).toBe('Builder');
    expect(tierFromScore(46)).toBe('Architect');
    expect(tierFromScore(75)).toBe('Architect');
    expect(tierFromScore(76)).toBe('Open Source Wizard');
    expect(tierFromScore(100)).toBe('Open Source Wizard');
  });

  it('clamps out-of-range scores instead of returning nothing', () => {
    expect(tierFromScore(-5)).toBe('Rookie');
    expect(tierFromScore(9999)).toBe('Open Source Wizard');
  });
});

describe('getTierStyle', () => {
  it('returns the matching style for a known tier', () => {
    expect(getTierStyle('Architect').accent).toBe('#F5A623');
  });

  it('falls back to Rookie styling for an unrecognized tier string', () => {
    expect(getTierStyle('Not A Real Tier').tier).toBe('Rookie');
  });

  it('defines every tier from docs §12 with a distinct accent color', () => {
    expect(TIER_STYLES.map((t) => t.tier)).toEqual([
      'Rookie',
      'Builder',
      'Architect',
      'Open Source Wizard',
    ]);
    const accents = new Set(TIER_STYLES.map((t) => t.accent));
    expect(accents.size).toBe(TIER_STYLES.length);
  });
});
