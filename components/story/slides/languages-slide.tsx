import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

const RING_R = 76;
const RING_C = 2 * Math.PI * RING_R;

export function LanguagesSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const entries = Object.entries(snapshot.languages.breakdown)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (!snapshot.languages.favorite || entries.length === 0) {
    return (
      <SlideShell eyebrow="Languages">
        <EmptyChapterNote
          label="No public code yet"
          title="No language breakdown found"
          detail="Push code to a public repository and your primary languages will fill in here."
        />
      </SlideShell>
    );
  }

  const totalPct = entries.reduce((sum, [, pct]) => sum + pct, 0) || 100;
  let running = 0;
  const segments = entries.map(([name, percent], i) => {
    const frac = Math.max(percent, 0) / Math.max(totalPct, 100);
    const len = frac * RING_C;
    const offset = -running * RING_C;
    running += frac;
    return { name, percent, len, offset, color: i === 0 ? 'var(--accent)' : `color-mix(in srgb, var(--quiet) ${Math.max(30, 88 - i * 18)}%, var(--paper))` };
  });

  const topPercent = entries[0]?.[1];

  return (
    <SlideShell eyebrow="Favorite language">
      <div className={s.split}>
        <div className={s.splitLead}>
          {/* Bespoke Proportional Donut Ring */}
          <div className={s.donutWrap}>
            <svg viewBox="0 0 190 190" className={s.donutSvg} aria-hidden="true">
              <circle
                cx="95"
                cy="95"
                r={RING_R}
                fill="none"
                stroke="var(--rule)"
                strokeWidth="18"
              />
              {segments.map((seg) => (
                <circle
                  key={seg.name}
                  cx="95"
                  cy="95"
                  r={RING_R}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${seg.len} ${RING_C}`}
                  strokeDashoffset={seg.offset}
                />
              ))}
            </svg>
            <div className={s.donutCenter}>
              <strong>{topPercent}%</strong>
              <span>{snapshot.languages.favorite}</span>
            </div>
          </div>
        </div>
        <div className={s.stackCard}>
          <p className={s.stackCardTitle}>Share of total code (0–100%)</p>
          <div className={s.rankList}>
            {entries.map(([name, percent], i) => (
              <div key={name} className={s.rankRow}>
                <span className={s.rankName}>
                  <span
                    className={s.rankDot}
                    style={{ background: segments[i].color }}
                    aria-hidden
                  />
                  {name}
                </span>
                <div className={s.rankTrack}>
                  <div
                    className={s.rankFill}
                    style={{
                      width: `${Math.max(percent, 1.5)}%`,
                      background: segments[i].color,
                    }}
                  />
                </div>
                <span className={s.rankVal}>{Number(percent).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SlideShell>
  );
}
