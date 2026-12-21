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
  bgFrom: '#130F15',
  bgTo: '#1D161E',
  text: '#F8F1F5',
  textMuted: '#C4B5C2',
  textFaint: '#9E8D9B',
  brand: '#E83E8C',
  chipBg: 'rgba(248, 241, 245, 0.05)',
  chipBorder: '#493A47',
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

/** How many stat chips the card has room for — two rows of three, on both variants. */
const MAX_STAT_CHIPS = 6;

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
  if (typeof data.reposCreated === 'number') {
    stats.push({ label: 'Repos created', value: data.reposCreated.toLocaleString(), accent });
  }
  if (typeof data.totalContributions === 'number') {
    stats.push({ label: 'Contributions', value: data.totalContributions.toLocaleString(), accent });
  }
  if (typeof data.growthPercent === 'number') {
    const sign = data.growthPercent > 0 ? '+' : '';
    stats.push({ label: 'YoY growth', value: `${sign}${data.growthPercent}%`, accent });
  }

  return stats.slice(0, MAX_STAT_CHIPS);
}

/**
 * Two rows of up to three chips — a fixed 3-column grid rather than a
 * flex-wrap, since Satori's wrapping support is unreliable at small
 * widths and this way the row split is explicit and predictable.
 */
function StatGrid({ data }: { data: ShareCardData }) {
  const stats = buildStats(data);
  const rows = [stats.slice(0, 3), stats.slice(3, 6)].filter((row) => row.length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {rows.map((row, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'row', gap: 12 }}>
          {row.map((stat) => (
            <StatChip key={stat.label} {...stat} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Fixed swatches for up to 3 language segments, at decreasing intensity of the tier accent — same visual language as the heatmap's intensity levels. */
const LANGUAGE_BAR_OPACITY = [1, 0.55, 0.3];

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * A segmented horizontal bar showing the top languages by share of
 * bytes, plus a small legend row underneath. Renders nothing when
 * there's no breakdown to show, so callers can render it unconditionally.
 */
function LanguageBar({ data, accent, width }: { data: ShareCardData; accent: string; width: number }) {
  const languages = data.languageBreakdown;
  if (!languages || languages.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          display: 'flex',
          width,
          height: 10,
          borderRadius: 6,
          overflow: 'hidden',
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
        }}
      >
        {languages.map((lang, i) => (
          <div
            key={lang.name}
            style={{
              display: 'flex',
              width: `${lang.percent}%`,
              height: '100%',
              backgroundColor: hexToRgba(accent, LANGUAGE_BAR_OPACITY[i] ?? 0.3),
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'row', gap: 16 }}>
        {languages.map((lang, i) => (
          <div key={lang.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div
              style={{
                display: 'flex',
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: hexToRgba(accent, LANGUAGE_BAR_OPACITY[i] ?? 0.3),
              }}
            />
            <span style={{ fontFamily: FONT.body, fontSize: 13, color: COLORS.textMuted }}>
              {lang.name} {lang.percent}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Fixed swatches, brightest for the busiest day tapering down — same "intensity" language as the heatmap and language bar. */
const WEEKDAY_BAR_HEIGHT = 56;

/**
 * A compact 7-bar "when you code" chart, mirroring the weekday slide
 * from the story view. Renders nothing when there's no breakdown to
 * show, so callers can render it unconditionally.
 */
function WeekdayBar({ data, accent, width }: { data: ShareCardData; accent: string; width: number }) {
  const days = data.weekdayBreakdown;
  if (!days || days.length === 0) return null;

  const max = Math.max(...days.map((d) => d.totalContributions));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width }}>
      <div style={{ display: 'flex', flexDirection: 'row', gap: 6, width, height: WEEKDAY_BAR_HEIGHT }}>
        {days.map((d) => {
          const heightPercent = max > 0 ? Math.max((d.totalContributions / max) * 100, 6) : 6;
          const opacity = d.totalContributions > 0 ? Math.max(d.totalContributions / max, 0.35) : 0.15;
          return (
            <div
              key={d.day}
              style={{
                display: 'flex',
                flex: 1,
                height: '100%',
                alignItems: 'flex-end',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  width: '100%',
                  height: `${heightPercent}%`,
                  borderRadius: 4,
                  backgroundColor: hexToRgba(accent, opacity),
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', flexDirection: 'row', gap: 6, width }}>
        {days.map((d) => (
          <span
            key={d.day}
            style={{
              display: 'flex',
              flex: 1,
              justifyContent: 'center',
              fontFamily: FONT.mono,
              fontSize: 10,
              color: COLORS.textFaint,
            }}
          >
            {d.day.slice(0, 3)}
          </span>
        ))}
      </div>
    </div>
  );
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
  // The mini heatmap now spans the whole wrapped year (see
  // MiniHeatmapGraphic's maxWeeks default), so the label should say so
  // rather than "recent activity" — the old label described a 20-week
  // window that no longer matches what's actually drawn.
  const label = data.year ? `${data.year} ACTIVITY` : 'YEAR IN ACTIVITY';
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
        {label}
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
        <WeekdayBar data={data} accent={accent} width={280} />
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
        <StatGrid data={data} />
        <LanguageBar data={data} accent={accent} width={360} />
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

      <StatGrid data={data} />

      <LanguageBar data={data} accent={accent} width={420} />

      <WeekdayBar data={data} accent={accent} width={420} />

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
        borderTop: `6px solid ${COLORS.brand}`,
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
