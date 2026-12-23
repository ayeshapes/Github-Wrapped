import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function MonthlySlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { monthlyBreakdown, peakMonth, quietestMonth } = snapshot.activityPattern;

  if (monthlyBreakdown.length === 0) {
    return (
      <SlideShell eyebrow="Month by month">
        <EmptyChapterNote
          label={`${snapshot.year}`}
          title="No monthly activity recorded yet"
          detail="Monthly totals will plot here once public contributions are recorded."
        />
      </SlideShell>
    );
  }

  const max = Math.max(...monthlyBreakdown.map((m) => m.totalContributions));
  const hasActivity = max > 0;

  return (
    <SlideShell eyebrow="Month by month">
      <h2>Your year, month by month</h2>

      <div className={s.barPanel}>
        <div className={s.barGrid} style={{ paddingTop: hasActivity ? 20 : 0 }}>
          {monthlyBreakdown.map((m) => {
            const isPeak = hasActivity && m.totalContributions === max;
            const heightPct =
              hasActivity && m.totalContributions > 0
                ? Math.max((m.totalContributions / max) * 100, 4)
                : 0;
            return (
              <div
                key={m.month}
                title={`${m.label}: ${m.totalContributions.toLocaleString()} contributions`}
                className={s.barCol}
              >
                <div
                  className={s.barTrack}
                  role="img"
                  aria-label={`${m.label}: ${m.totalContributions} contributions`}
                >
                  {isPeak && (
                    <span className={s.barPeakValue} aria-hidden="true">
                      {m.totalContributions.toLocaleString()}
                    </span>
                  )}
                  {m.totalContributions > 0 && hasActivity ? (
                    <div
                      className={s.barFill}
                      style={{
                        height: `${heightPct}%`,
                        background: isPeak ? 'var(--accent)' : 'var(--ink)',
                        opacity: isPeak ? 1 : Math.max(m.totalContributions / max, 0.28),
                      }}
                    />
                  ) : (
                    <div className={s.barFillZero} aria-hidden="true" />
                  )}
                </div>
                <span className={`${s.barLabel} ${isPeak ? s.barLabelPeak : ''}`}>
                  {m.label.slice(0, 3)}
                </span>
              </div>
            );
          })}
        </div>

        <div className={s.barMeta}>
          {hasActivity ? (
            <>
              {peakMonth && (
                <span>
                  Busiest: <span className={s.barMetaPeak}>{peakMonth.label}</span> (
                  {peakMonth.totalContributions.toLocaleString()})
                </span>
              )}
              {quietestMonth && (
                <span>
                  Quietest: <strong>{quietestMonth.label}</strong> (
                  {quietestMonth.totalContributions.toLocaleString()})
                </span>
              )}
            </>
          ) : (
            <span>No public contributions recorded in any month of {snapshot.year}.</span>
          )}
        </div>
      </div>
    </SlideShell>
  );
}
