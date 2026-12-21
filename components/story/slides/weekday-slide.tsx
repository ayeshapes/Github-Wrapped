import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function WeekdaySlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { weekdayBreakdown, activeDays, activeDayPercent, mostProductiveDay } =
    snapshot.activityPattern;

  if (weekdayBreakdown.length === 0 || weekdayBreakdown.every((d) => d.totalContributions === 0)) {
    return (
      <SlideShell eyebrow="Weekday rhythm">
        <EmptyChapterNote
          label="When you code"
          title="No weekly rhythm recorded yet"
          detail="Contributions broken down by day of the week appear once public activity is logged."
        />
      </SlideShell>
    );
  }

  const max = Math.max(...weekdayBreakdown.map((d) => d.totalContributions), 1);
  const cx = 140;
  const cy = 140;
  const maxR = 96;
  const count = weekdayBreakdown.length;

  const points = weekdayBreakdown.map((d, i) => {
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
    const r = 16 + (d.totalContributions / max) * (maxR - 16);
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    const lx = cx + Math.cos(angle) * (maxR + 22);
    const ly = cy + Math.sin(angle) * (maxR + 22);
    return { d, x, y, lx, ly, isPeak: d.totalContributions === max };
  });

  const polyPath =
    points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z';

  return (
    <SlideShell eyebrow="Weekday rhythm">
      <div className={s.split}>
        <div className={s.splitLead}>
          <p className={s.eyebrowLabel}>Weekly tempo</p>
          <h2>{mostProductiveDay ? `${mostProductiveDay}s hit hardest` : 'Your weekly rhythm'}</h2>
          {activeDayPercent !== null && (
            <p className={s.leadCopy}>
              Active on <strong>{activeDays.toLocaleString()}</strong> days —{' '}
              <strong>{activeDayPercent}%</strong> of this report window.
            </p>
          )}
        </div>
        {/* Bespoke 7-Day Radial Polar Radar Wheel */}
        <div className={s.radarWrap}>
          <svg
            viewBox="0 0 280 280"
            className={s.radarSvg}
            role="img"
            aria-label={`Weekly activity radar wheel. Peak day: ${mostProductiveDay ?? 'N/A'}.`}
          >
            {[0.33, 0.66, 1].map((ring) => (
              <circle
                key={ring}
                cx={cx}
                cy={cy}
                r={maxR * ring}
                fill="none"
                stroke="var(--rule)"
                strokeDasharray={ring === 1 ? undefined : '2 4'}
              />
            ))}
            {points.map((p) => (
              <line
                key={p.d.day}
                x1={cx}
                y1={cy}
                x2={cx + ((p.lx - cx) * maxR) / (maxR + 22)}
                y2={cy + ((p.ly - cy) * maxR) / (maxR + 22)}
                stroke="var(--rule)"
                strokeWidth="1"
              />
            ))}
            <path
              d={polyPath}
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {points.map((p) => (
              <g key={p.d.day}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={p.isPeak ? 5 : 3.5}
                  fill={p.isPeak ? 'var(--accent)' : 'var(--ink)'}
                />
                <text
                  x={p.lx}
                  y={p.ly + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="var(--font-geist-mono), monospace"
                  fontWeight={p.isPeak ? '700' : '500'}
                  fill={p.isPeak ? 'var(--accent)' : 'var(--quiet)'}
                >
                  {p.d.day.slice(0, 3).toUpperCase()}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </SlideShell>
  );
}
