import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getTierStyle } from '@/lib/og/tier-styles';
import { groupIntoWeeks, intensityLevel, maxCountInWeeks } from '@/lib/og/heatmap-grid';
import s from '../annual-report.module.css';

const fmt = new Intl.NumberFormat('en-US');
const dateLabel = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const stamp = (date: string) => dateLabel.format(new Date(date + 'T00:00:00Z'));

const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

export function LevelSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { tier, description } = getTierStyle(snapshot.level.tier);
  const weeks = groupIntoWeeks(snapshot.heatmap);
  const peak = maxCountInWeeks(weeks);
  const days = snapshot.heatmap.length;
  const { activeDays } = snapshot.activityPattern;
  const first = snapshot.heatmap[0]?.date;
  const last = snapshot.heatmap[days - 1]?.date;
  const cells = Math.max(1, weeks.length);
  const score = Math.max(0, Math.min(100, snapshot.level.score));
  const dashOffset = RING_C * (1 - score / 100);
  const summaryNote =
    snapshot.totalContributions === 0
      ? `No public contributions in ${snapshot.year}; score reflects public repos and history.`
      : `${description}.`;

  return (
    <article className={s.cover}>
      <div className={s.coverLead}>
        <h1 className={s.coverTitle}>
          <span className={s.coverNumber}>{fmt.format(snapshot.totalContributions)}</span>
          <span className={s.coverLabel}>
            {snapshot.totalContributions === 1 ? 'contribution' : 'contributions'} in{' '}
            {snapshot.year}
          </span>
        </h1>
        {/* Bespoke Score Gauge Ring */}
        <div className={s.scoreRingWrap}>
          <svg
            viewBox="0 0 68 68"
            className={s.scoreRing}
            aria-hidden="true"
          >
            <circle
              cx="34"
              cy="34"
              r={RING_R}
              fill="none"
              stroke="var(--rule)"
              strokeWidth="5"
            />
            <circle
              cx="34"
              cy="34"
              r={RING_R}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 34 34)"
            />
          </svg>
          <div className={s.scoreRingText}>
            <span>Score</span>
            <strong>
              {score}
              <b>/100</b>
            </strong>
          </div>
        </div>
      </div>
      <figure className={s.plate}>
        <figcaption>
          <span>Daily activity</span>
          {first && last && (
            <span>
              {stamp(first)}
              {first !== last && <> to {stamp(last)}</>}
            </span>
          )}
        </figcaption>
        {days === 0 ? (
          <p className={s.emptyGrid}>No daily activity data was returned for this year.</p>
        ) : (
          <svg
            viewBox={`0 0 ${cells * 10 - 2} 68`}
            className={s.chart}
            role="img"
            aria-label={`Daily contribution grid: ${activeDays} active ${activeDays === 1 ? 'day' : 'days'} of ${days} recorded. Busiest day: ${peak}.`}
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
                      data-level={intensityLevel(day.count, peak)}
                    >
                      <title>
                        {day.date}: {fmt.format(day.count)}{' '}
                        {day.count === 1 ? 'contribution' : 'contributions'}
                      </title>
                    </rect>
                  ),
              ),
            )}
          </svg>
        )}
        <div className={s.plateFoot}>
          <span>
            {fmt.format(activeDays)} active {activeDays === 1 ? 'day' : 'days'}
          </span>
          <span className={s.legend} aria-hidden="true">
            Less
            <i />
            <i />
            <i />
            <i />
            <i />
            More
          </span>
        </div>
      </figure>
      <div className={s.profile}>
        <span className={s.tier}>{tier}</span>
        <span className={s.description}>{summaryNote}</span>
        <span className={s.score}>
          Developer score <strong>{score}</strong>/100
        </span>
      </div>
    </article>
  );
}
