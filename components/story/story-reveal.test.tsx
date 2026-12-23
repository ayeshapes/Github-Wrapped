import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { StoryReveal } from './story-reveal';
import { SocialSlide } from './slides/social-slide';

const snapshot: WrappedSnapshot = {
  username: 'test-reader',
  year: 2026,
  generatedAt: '2026-01-05T00:00:00Z',
  level: { tier: 'Builder', score: 40 },
  heatmap: [
    { date: '2026-01-04', count: 3 },
    { date: '2026-01-05', count: 0 },
  ],
  totalContributions: 3,
  totalRepos: 1,
  streak: { longest: 1, current: 0, longestStartDate: '2026-01-04', longestEndDate: '2026-01-04' },
  activityPattern: {
    mostProductiveDay: null,
    weekdayBreakdown: [],
    monthlyBreakdown: [],
    peakMonth: null,
    quietestMonth: null,
    activeDays: 1,
    activeDayPercent: 50,
  },
  languages: { favorite: null, breakdown: {}, evolution: [] },
  frameworks: [],
  frameworkCounts: {},
  topRepo: null,
  social: {
    stars: 0,
    forks: 0,
    pullRequests: { opened: 0, merged: 0 },
    issues: { opened: 0, closed: 0 },
    starsPerRepo: 0,
    prMergeRate: null,
    prMergeRateCapped: false,
  },
  buildingPace: { daysPerRepo: null },
  growth: { contributions: { current: 3, previous: 0, deltaAbsolute: 3, deltaPercent: null } },
  repoAge: {
    newRepoCount: 1,
    maintainedRepoCount: 0,
    newRepoNames: ['sample'],
    maintainedRepoNames: [],
  },
  achievements: [],
  timeline: [],
  funFacts: [],
  highlight: null,
  personality: 'Keeps notes in the margins.',
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('GitHub Replay reading controls', () => {
  it('labels cumulative community stats and shows the real counts already returned', () => {
    render(
      <SocialSlide
        snapshot={{
          ...snapshot,
          social: {
            ...snapshot.social,
            pullRequests: { opened: 47, merged: 31 },
            issues: { opened: 23, closed: 18 },
          },
        }}
      />,
    );
    expect(screen.getByText(/account totals to date, not just 2026/i)).toBeInTheDocument();
    expect(screen.getByText('Pull requests opened').nextElementSibling).toHaveTextContent(
      '47 / 31 merged',
    );
    expect(screen.getByText('Issues opened').nextElementSibling).toHaveTextContent(
      '23 / 18 closed',
    );
  });
  it('waits for the reader and exposes real progress and data', () => {
    render(<StoryReveal snapshot={snapshot} />);
    expect(
      screen.getByRole('img', { name: /daily contribution grid: 1 active day of 2 recorded/i }),
    ).toBeInTheDocument();
    const progress = screen.getByRole('progressbar');
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByRole('button', { name: 'Previous slide' })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(12000);
    });
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(progress).toHaveAttribute('aria-valuenow', '2');
    fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(progress).toHaveAttribute('aria-valuenow', '1');
  });
  it('keeps the manual control focused and distinguishes forward and backward turns', () => {
    render(<StoryReveal snapshot={snapshot} />);
    const next = screen.getByRole('button', { name: 'Next slide' });
    const progress = screen.getByRole('progressbar');
    expect(document.querySelector('[aria-roledescription="slide"]')).toHaveAttribute(
      'data-motion',
      'initial',
    );
    expect(screen.queryByRole('button', { name: /play|pause/i })).not.toBeInTheDocument();
    next.focus();
    fireEvent.click(next);
    expect(next).toHaveFocus();
    expect(document.querySelector('[aria-roledescription="slide"]')).toHaveAttribute(
      'data-motion',
      'next',
    );
    act(() => {
      vi.advanceTimersByTime(60000);
    });
    expect(progress).toHaveAttribute('aria-valuenow', '2');
    fireEvent.keyDown(next, { key: 'ArrowLeft' });
    expect(document.querySelector('[aria-roledescription="slide"]')).toHaveAttribute(
      'data-motion',
      'back',
    );
    expect(progress).toHaveAttribute('aria-valuenow', '1');
  });
  it('lets document scrolling through and reflows timeline details instead of nesting a scroller', () => {
    render(
      <StoryReveal
        snapshot={{
          ...snapshot,
          timeline: [
            {
              id: 'account-created',
              date: '2026-01-01',
              label: 'Joined',
              description: 'Opened an account',
            },
          ],
        }}
      />,
    );
    const progress = screen.getByRole('progressbar');
    const stage = screen.getByRole('region', { name: /1 of 15/ }).parentElement!;
    const swipe = (el: Element, x: number, y: number) => {
      fireEvent.touchStart(el, { touches: [{ clientX: 200, clientY: 200 }] });
      fireEvent.touchEnd(el, { changedTouches: [{ clientX: x, clientY: y }] });
    };
    swipe(stage, 205, 80);
    fireEvent.keyDown(window, { key: 'ArrowRight', ctrlKey: true });
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    swipe(stage, 100, 202);
    expect(progress).toHaveAttribute('aria-valuenow', '2');
    for (let i = 2; i < 12; i++)
      fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('list', { name: 'Milestones' })).toHaveTextContent('Opened an account');
    expect(
      screen.getByRole('list', { name: 'Milestones' }).closest('[data-native-scroll]'),
    ).toBeNull();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(progress).toHaveAttribute('aria-valuenow', '13');
  });
  it('renders an outgoing copy only during motion and never exposes duplicate chapters to assistive tech', () => {
    render(<StoryReveal snapshot={snapshot} />);
    const previous = screen.getByRole('region', { name: /year in activity/i });
    const stage = previous.parentElement!;
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    const outgoing = stage.querySelector('[inert][aria-hidden="true"]')!;
    expect(outgoing).toHaveTextContent('3contributions in 2026');
    expect(screen.queryByRole('region', { name: /year in activity/i })).not.toBeInTheDocument();
    fireEvent(outgoing, new Event('animationend'));
    expect(stage.querySelector('[inert]')).toBeNull();
  });
  it('keeps the new chapter immediate and does not mount an outgoing copy with reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
    render(<StoryReveal snapshot={snapshot} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(
      screen
        .getByRole('region', { name: /2 of 14: streak/i })
        .parentElement?.querySelector('[inert]'),
    ).toBeNull();
  });
  it('uses the authoritative annual total without fabricating days missing from GitHub', () => {
    render(
      <StoryReveal
        snapshot={{
          ...snapshot,
          totalContributions: 1234,
          heatmap: [],
          activityPattern: { ...snapshot.activityPattern, activeDays: 0 },
        }}
      />,
    );
    expect(
      screen.getByRole('heading', { name: /1,234.*contributions in 2026/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/no daily activity data was returned/i)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /daily contribution grid/i })).not.toBeInTheDocument();
  });
  it('omits data-less optional chapters, reaches the personalized download action and can replay', () => {
    render(<StoryReveal snapshot={snapshot} />);
    const progress = screen.getByRole('progressbar');
    const count = Number(progress.getAttribute('aria-valuemax'));
    expect(count).toBe(14);
    for (let i = 1; i < count; i++)
      fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('button', { name: 'Download recap card' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Read again' }));
    expect(progress).toHaveAttribute('aria-valuenow', '1');
  });
});
