import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import {
  groupIntoWeeks,
  takeRecentWeeks,
  maxCountInWeeks,
  intensityLevel,
} from '@/lib/og/heatmap-grid';
import s from '../annual-report.module.css';

export function HeatmapSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const weeks = takeRecentWeeks(groupIntoWeeks(snapshot.heatmap), 26);
  const max = maxCountInWeeks(weeks);
  const activeInWindow = weeks
    .flat()
    .filter((day): day is NonNullable<typeof day> => Boolean(day && day.count > 0)).length;

  const weeklyTotals = weeks.map((week) =>
    week.reduce((sum, day) => sum + (day ? day.count : 0), 0),
  );
  const peakWeekVal = Math.max(...weeklyTotals, 0);
  const peakWeekIdx = weeklyTotals.indexOf(peakWeekVal);
  const spW = 520;
  const spH = 60;
  const pts = weeklyTotals.map((val, i) => {
    const x = weeklyTotals.length > 1 ? (i / (weeklyTotals.length - 1)) * spW : spW / 2;
    const y = peakWeekVal > 0 ? spH - 7 - (val / peakWeekVal) * (spH - 16) : spH - 7;
    return [x, y] as const;
  });
  const linePath = pts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  const areaPath = pts.length ? `${linePath} L${spW} ${spH} L0 ${spH} Z` : '';

  return (
    <SlideShell eyebrow={`${snapshot.year} contributions`}>
      <div className={s.split} style={{ alignItems: 'center' }}>
        <div className={s.splitLead}>
          <h2 className={s.bigStat}>{snapshot.totalContributions.toLocaleString()}</h2>
          <p className={s.caption}>
            {snapshot.totalContributions === 1 ? 'Public contribution' : 'Public contributions'} in{' '}
            {snapshot.year}.
          </p>
          {weeks.length > 0 && (
            <div className={s.inlineStatPair}>
              <span>
                <strong>{activeInWindow}</strong> active days (last {weeks.length}w)
              </span>
              <span>
                Peak week <strong>{peakWeekVal.toLocaleString()}</strong>
              </span>
            </div>
          )}
        </div>

        {weeks.length ? (
          <figure className={s.activityDetail} style={{ marginTop: 0 }}>
            <figcaption className={s.activityCaption}>
              <span>
                Momentum · {weeks.length} {weeks.length === 1 ? 'week' : 'weeks'}
              </span>
              <span>Peak day: {max.toLocaleString()}</span>
            </figcaption>
            <svg viewBox={`0 0 ${spW} ${spH}`} className={s.sparkSvg} aria-hidden="true">
              {areaPath && <path d={areaPath} fill="var(--accent-soft)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              )}
              {peakWeekVal > 0 && pts[peakWeekIdx] && (
                <circle
                  cx={pts[peakWeekIdx][0]}
                  cy={pts[peakWeekIdx][1]}
                  r="4"
                  fill="var(--surface-card)"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
              )}
            </svg>
            <svg
              viewBox={`0 0 ${Math.max(1, weeks.length) * 10 - 2} 68`}
              className={s.chartCompact}
              role="img"
              aria-label={`Daily contribution grid for the latest ${weeks.length} ${weeks.length === 1 ? 'week' : 'weeks'}`}
            >
              {weeks.map((week, w) =>
                week.map(
                  (day, d) =>
                    day && (
                      <rect
                        key={day.date}
                        x={w * 10}
                        y={d * 10}
                        width={8}
                        height={8}
                        rx={1.2}
                        data-level={intensityLevel(day.count, max)}
                      >
                        <title>
                          {day.date}: {day.count}{' '}
                          {day.count === 1 ? 'contribution' : 'contributions'}
                        </title>
                      </rect>
                    ),
                ),
              )}
            </svg>
          </figure>
        ) : (
          <p className={s.leadCopy}>No daily activity data was returned for this year.</p>
        )}
      </div>
    </SlideShell>
  );
}
