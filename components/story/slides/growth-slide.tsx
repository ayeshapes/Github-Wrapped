import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function GrowthSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { growth, year } = snapshot;
  const { previous, current, deltaPercent } = growth.contributions;

  if (previous === 0 && current === 0) {
    return (
      <SlideShell eyebrow="Growth">
        <EmptyChapterNote
          label={`${year} vs. ${year - 1}`}
          title="Not enough history to compare yet"
          detail="Year-over-year growth appears once public contributions are recorded in this year or the previous one."
        />
      </SlideShell>
    );
  }

  const max = Math.max(previous, current, 1);
  const prevPct = Math.max((previous / max) * 100, previous > 0 ? 6 : 2);
  const currPct = Math.max((current / max) * 100, current > 0 ? 6 : 2);
  const isUp = current > previous;
  const isFlat = current === previous;
  const deltaLabel = isFlat
    ? 'Even with last year'
    : deltaPercent === null
      ? 'First active year'
      : `${isUp ? '↑' : '↓'} ${Math.abs(deltaPercent).toLocaleString('en-US')}% vs ${year - 1}`;

  return (
    <SlideShell eyebrow="Growth">
      <div className={s.split}>
        <div className={s.splitLead}>
          <p className={s.eyebrowLabel}>
            {year} vs. {year - 1}
          </p>
          <h2>{deltaLabel}</h2>
          <p className={s.leadCopy}>
            Public contribution volume compared directly across both calendar years.
          </p>
        </div>
        {/* Bespoke Dual-Tower Comparison */}
        <div className={s.towerPair} role="img" aria-label={`${year - 1}: ${previous} contributions. ${year}: ${current} contributions.`}>
          <div className={s.towerCol}>
            <span className={s.towerVal}>{previous.toLocaleString()}</span>
            <div className={s.towerTrack}>
              <div
                className={s.towerBar}
                style={{ height: `${prevPct}%`, background: 'var(--quiet)', opacity: 0.45 }}
              />
            </div>
            <span className={s.towerYear}>{year - 1}</span>
          </div>
          <div className={s.towerCol}>
            <span className={s.towerVal} style={{ color: 'var(--accent)' }}>
              {current.toLocaleString()}
            </span>
            <div className={s.towerTrack}>
              <div
                className={s.towerBar}
                style={{ height: `${currPct}%`, background: 'var(--accent)' }}
              />
            </div>
            <span className={s.towerYear} style={{ color: 'var(--ink)' }}>
              {year}
            </span>
          </div>
        </div>
      </div>
    </SlideShell>
  );
}
