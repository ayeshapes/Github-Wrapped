/**
 * The share-card visual template (#l38a52, #m91e76): one JSX tree that
 * both card sizes render, laid out differently per `variant` so the
 * square crop (#m91e76, tuned for LinkedIn/X native posting) isn't just
 * a cropped landscape card but an intentionally centered composition.
 *
 * Design language: a near-black "night session" background with the
 * developer's *tier* driving the accent color (not one fixed brand
 * color) — Rookie/Builder/Architect/Wizard each read as a visibly
 * different card. Space Grotesk carries the headline score, JetBrains
 * Mono carries the stat numbers and handle (a nod to the subject
 * matter), Inter carries the personality quote. The mini heatmap
 * (#n27b40) is the card's signature element: a glowing commit trail
 * along the bottom rendered in the same tier accent.
 *
 * This is plain Satori JSX — inline styles only, `display: 'flex'` on
 * every container (Satori's default/only layout mode), no Tailwind
 * classes (Satori doesn't read stylesheets). Not a client component;
 * never rendered by React/the browser, only by `ImageResponse` in the
 * `/api/card` route.
 */

import { getTierStyle } from '@/lib/og/tier-styles';
import { MiniHeatmapGraphic } from '@/components/MiniHeatmapGraphic';
import type { ShareCardData, ShareCardVariant } from '@/lib/og/types';

const FONT = {
  display: 'Space Grotesk',
  mono: 'JetBrains Mono',
  body: 'Inter',
};

const COLORS = {
  bgFrom: '#100D18',
  bgTo: '#050609',
  text: '#F5F3FF',
  textMuted: '#9CA3C7',
  textFaint: '#5B5E78',
  chipBg: 'rgba(255, 255, 255, 0.06)',
  chipBorder: 'rgba(255, 255, 255, 0.10)',
};

interface StatChipProps {
  label: string;
  value: string;
  accent: string;
}

function StatChip({ label, value, accent }: StatChipProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: '14px 20px',
        borderRadius: 14,
        backgroundColor: COLORS.chipBg,
        border: `1px solid ${COLORS.chipBorder}`,
      }}
    >
      <span style={{ fontFamily: FONT.mono, fontSize: 22, color: accent, fontWeight: 600 }}>
        {value}
      </span>
      <span
        style={{
          fontFamily: FONT.body,
          fontSize: 13,
          color: COLORS.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 1,
        }}
      >
        {label}
      </span>
    </div>
  );
}

function buildStats(data: ShareCardData): StatChipProps[] {
  const accent = getTierStyle(data.tier).accent;
  const stats: StatChipProps[] = [];

  if (typeof data.longestStreak === 'number') {
    stats.push({ label: 'Longest streak', value: `${data.longestStreak}d`, accent });
  }
  if (data.topLanguage) {
    stats.push({ label: 'Top language', value: data.topLanguage, accent });
  }
  if (typeof data.starsEarned === 'number') {
    stats.push({ label: 'Stars earned', value: data.starsEarned.toLocaleString(), accent });
  }
  if (typeof data.reposCreated === 'number' && stats.length < 3) {
    stats.push({ label: 'Repos created', value: data.reposCreated.toLocaleString(), accent });
  }

  return stats.slice(0, 3);
}

function LevelBadge({ data }: { data: ShareCardData }) {
  const style = getTierStyle(data.tier);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '8px 16px',
          borderRadius: 999,
          backgroundColor: style.accentSoft,
        }}
      >
        <span
          style={{
            fontFamily: FONT.mono,
            fontSize: 15,
            fontWeight: 600,
            color: style.accent,
            letterSpacing: 0.5,
          }}
        >
          {data.tier.toUpperCase()}
        </span>
      </div>
      <span style={{ fontFamily: FONT.display, fontSize: 88, fontWeight: 700, color: COLORS.text }}>
        {data.score}
      </span>
      <span style={{ fontFamily: FONT.body, fontSize: 15, color: COLORS.textMuted }}>
        developer score
      </span>
    </div>
  );
}

function PersonalityQuote({ text, variant }: { text: string; variant: ShareCardVariant }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span
        style={{
          fontFamily: FONT.display,
          fontSize: 40,
          color: COLORS.textFaint,
          lineHeight: 1,
        }}
      >
        “
      </span>
      <span
        style={{
          fontFamily: FONT.body,
          fontSize: variant === 'square' ? 30 : 26,
          lineHeight: 1.4,
          color: COLORS.text,
          maxWidth: variant === 'square' ? 780 : 620,
          textAlign: variant === 'square' ? 'center' : 'left',
        }}
      >
        {text}
      </span>
    </div>
  );
}

function HeatmapStrip({ data, accent }: { data: ShareCardData; accent: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <MiniHeatmapGraphic days={data.heatmap} accent={accent} />
      <span
        style={{
          fontFamily: FONT.mono,
          fontSize: 12,
          color: COLORS.textFaint,
          letterSpacing: 0.5,
        }}
      >
        RECENT ACTIVITY
      </span>
    </div>
  );
}

function Watermark({ username }: { username: string }) {
  return (
    <span style={{ fontFamily: FONT.mono, fontSize: 15, color: COLORS.textFaint }}>
      github-wrapped.dev/{username}
    </span>
  );
}

export interface ShareCardProps {
  data: ShareCardData;
  variant: ShareCardVariant;
}

/**
 * Landscape (1200×630): two columns — badge/score on the left, quote +
 * stats + heatmap stacked on the right. Optimized for a wide OG preview.
 */
function LandscapeLayout({ data }: { data: ShareCardData }) {
  const accent = getTierStyle(data.tier).accent;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        width: '100%',
        height: '100%',
        padding: 64,
        justifyContent: 'space-between',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100%',
        }}
      >
        <LevelBadge data={data} />
        <span style={{ fontFamily: FONT.mono, fontSize: 22, color: COLORS.text }}>
          @{data.username}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100%',
          maxWidth: 660,
        }}
      >
        <PersonalityQuote text={data.personality} variant="landscape" />
        <div style={{ display: 'flex', flexDirection: 'row', gap: 16 }}>
          {buildStats(data).map((stat) => (
            <StatChip key={stat.label} {...stat} />
          ))}
        </div>
        <HeatmapStrip data={data} accent={accent} />
      </div>
    </div>
  );
}

/**
 * Square (1080×1080), #m91e76: everything centered in a single column so
 * the crop LinkedIn/X apply natively doesn't clip any content — nothing
 * sits near the left/right edges the way the landscape layout's two
 * columns do.
 */
function SquareLayout({ data }: { data: ShareCardData }) {
  const accent = getTierStyle(data.tier).accent;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        padding: 72,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <span style={{ fontFamily: FONT.mono, fontSize: 20, color: COLORS.textMuted }}>
          @{data.username}
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <LevelBadge data={data} />
        </div>
      </div>

      <PersonalityQuote text={data.personality} variant="square" />

      <div style={{ display: 'flex', flexDirection: 'row', gap: 16 }}>
        {buildStats(data).map((stat) => (
          <StatChip key={stat.label} {...stat} />
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <HeatmapStrip data={data} accent={accent} />
      </div>
    </div>
  );
}

export function ShareCard({ data, variant }: ShareCardProps) {
  return (
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        backgroundImage: `linear-gradient(160deg, ${COLORS.bgFrom} 0%, ${COLORS.bgTo} 100%)`,
        position: 'relative',
      }}
    >
      {variant === 'landscape' ? <LandscapeLayout data={data} /> : <SquareLayout data={data} />}
      <div style={{ display: 'flex', position: 'absolute', bottom: 28, right: 32 }}>
        <Watermark username={data.username} />
      </div>
    </div>
  );
}
