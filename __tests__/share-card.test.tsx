import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ShareCard } from '@/components/ShareCard';
import type { ShareCardData } from '@/lib/og/types';

const baseData: ShareCardData = {
  username: 'octocat',
  tier: 'Architect',
  score: 62,
  topLanguage: 'TypeScript',
  longestStreak: 47,
  starsEarned: 1289,
  reposCreated: 53,
  personality: 'You start 10 side projects before breakfast.',
  heatmap: [
    { date: '2026-01-01', count: 3 },
    { date: '2026-01-02', count: 0 },
  ],
};

describe('ShareCard', () => {
  it.each(['landscape', 'square'] as const)(
    'renders the level badge, top stats, and personality quote (%s)',
    (variant) => {
      render(<ShareCard data={baseData} variant={variant} />);

      expect(screen.getByText('ARCHITECT')).toBeInTheDocument();
      expect(screen.getByText('62')).toBeInTheDocument();
      expect(screen.getByText(baseData.personality)).toBeInTheDocument();
      expect(screen.getByText('47d')).toBeInTheDocument();
      expect(screen.getByText('TypeScript')).toBeInTheDocument();
      expect(screen.getByText('1,289')).toBeInTheDocument();
      expect(screen.getByText(`@${baseData.username}`)).toBeInTheDocument();
    },
  );

  it('embeds the mini heatmap graphic as an svg inside the card', () => {
    const { container } = render(<ShareCard data={baseData} variant="landscape" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('caps stat chips at 3 even when 4 stats are available', () => {
    render(<ShareCard data={baseData} variant="landscape" />);
    // longestStreak, topLanguage, starsEarned are all present -> reposCreated should be dropped.
    expect(screen.queryByText('53')).not.toBeInTheDocument();
  });

  it('falls back to the repo count stat when a higher-priority stat is missing', () => {
    const sparse: ShareCardData = {
      ...baseData,
      starsEarned: undefined,
    };
    render(<ShareCard data={sparse} variant="landscape" />);
    expect(screen.getByText('53')).toBeInTheDocument();
  });

  it('renders every tier with a visibly different badge color', () => {
    const tiers: ShareCardData['tier'][] = ['Rookie', 'Builder', 'Architect', 'Open Source Wizard'];
    const colors = new Set<string>();

    for (const tier of tiers) {
      const { unmount, getByText } = render(
        <ShareCard data={{ ...baseData, tier }} variant="landscape" />,
      );
      const badge = getByText(tier.toUpperCase());
      colors.add((badge as HTMLElement).style.color);
      unmount();
    }

    expect(colors.size).toBe(tiers.length);
  });
});
