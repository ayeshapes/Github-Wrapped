import { describe, expect, it } from 'vitest';
import { computeYearOverYear } from '@/lib/level/year-over-year';

describe('computeYearOverYear', () => {
  it('computes a positive delta and percent for growth', () => {
    const result = computeYearOverYear(150, 100);

    expect(result).toEqual({ current: 150, previous: 100, deltaAbsolute: 50, deltaPercent: 50 });
  });

  it('computes a negative delta and percent for a decline', () => {
    const result = computeYearOverYear(80, 100);

    expect(result).toEqual({ current: 80, previous: 100, deltaAbsolute: -20, deltaPercent: -20 });
  });

  it('rounds the percent to one decimal place', () => {
    const result = computeYearOverYear(103, 90);

    // (103 - 90) / 90 = 14.444...% -> 14.4
    expect(result.deltaPercent).toBe(14.4);
  });

  it('returns null percent (not Infinity or 0) when last year was zero', () => {
    const result = computeYearOverYear(25, 0);

    expect(result.deltaAbsolute).toBe(25);
    expect(result.deltaPercent).toBeNull();
  });

  it('reports zero change when current equals previous', () => {
    const result = computeYearOverYear(50, 50);

    expect(result.deltaAbsolute).toBe(0);
    expect(result.deltaPercent).toBe(0);
  });

  it('handles both years being zero', () => {
    const result = computeYearOverYear(0, 0);

    expect(result.deltaAbsolute).toBe(0);
    expect(result.deltaPercent).toBeNull();
  });
});
