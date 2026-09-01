import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { MiniHeatmapGraphic } from '@/components/MiniHeatmapGraphic';
import type { HeatmapDay } from '@/lib/github/heatmap-formatter';

function buildDays(count: number, startCount = 1): HeatmapDay[] {
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    return { date, count: i === 0 ? startCount : i % 5 };
  });
}

describe('MiniHeatmapGraphic', () => {
  it('renders one rect per grid slot (weeks × 7)', () => {
    const days = buildDays(21); // exactly 3 weeks of data
    const { container } = render(<MiniHeatmapGraphic days={days} accent="#F5A623" />);

    const rects = container.querySelectorAll('rect');
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    // groupIntoWeeks pads to full weeks, so slot count is a multiple of 7.
    expect(rects.length % 7).toBe(0);
    expect(rects.length).toBeGreaterThan(0);
  });

  it('caps the number of weeks rendered via maxWeeks', () => {
    const days = buildDays(365);
    const { container } = render(<MiniHeatmapGraphic days={days} accent="#F5A623" maxWeeks={10} />);

    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBeLessThanOrEqual(10 * 7);
  });

  it('renders a zero-activity day with the dim track color, not the accent', () => {
    const days: HeatmapDay[] = [{ date: '2026-06-01', count: 0 }];
    const { container } = render(<MiniHeatmapGraphic days={days} accent="#34D399" />);

    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBeGreaterThan(0);
    for (const rect of Array.from(rects)) {
      const fill = rect.getAttribute('fill') ?? '';
      expect(fill).not.toContain('52, 211, 153'); // #34D399 in rgb
    }
  });

  it('renders the busiest day using the full-strength tier accent', () => {
    const days: HeatmapDay[] = [
      { date: '2026-06-01', count: 1 },
      { date: '2026-06-02', count: 10 },
    ];
    const { container } = render(<MiniHeatmapGraphic days={days} accent="#34D399" />);

    const rects = Array.from(container.querySelectorAll('rect'));
    const brightest = rects.some((r) => r.getAttribute('fill') === 'rgba(52, 211, 153, 1)');
    expect(brightest).toBe(true);
  });

  it('renders a valid, non-crashing empty svg when there is no heatmap data', () => {
    const { container } = render(<MiniHeatmapGraphic days={[]} accent="#6E8CFF" />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelectorAll('rect')).toHaveLength(0);
  });
});
