import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import { formatStarsPerRepoCaption, formatPrMergeRateCaption } from '@/lib/level/impact-metrics';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

interface StatRow {
  code: string;
  value: string;
  label: string;
  meterPct?: number;
}

export function WeirdStatsSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const rows: StatRow[] = [];

  if (snapshot.buildingPace.daysPerRepo !== null) {
    rows.push({
      code: '01 / PACE',
      value: `1 / ${snapshot.buildingPace.daysPerRepo}d`,
      label: `Pace across ${snapshot.totalRepos.toLocaleString()} public repos (365-day scale)`,
    });
  }

  if (snapshot.social.starsPerRepo !== null) {
    rows.push({
      code: `0${rows.length + 1} / IMPACT`,
      value: snapshot.social.starsPerRepo.toLocaleString(),
      label: formatStarsPerRepoCaption(snapshot.totalRepos),
    });
  }

  if (snapshot.social.prMergeRate !== null) {
    const caption = formatPrMergeRateCaption(snapshot.social.prMergeRateCapped);
    rows.push({
      code: `0${rows.length + 1} / MERGE`,
      value: `${snapshot.social.prMergeRate}%`,
      label: caption ?? 'Pull requests merged',
      meterPct: Math.max(0, Math.min(100, snapshot.social.prMergeRate)),
    });
  }

  if (rows.length === 0) {
    return (
      <SlideShell eyebrow="Odds and ends">
        <EmptyChapterNote
          label="Extra metrics"
          title="Not enough public activity yet"
          detail="Repo cadence, stars per repo, and merge rate appear once enough public data is available."
        />
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Odds and ends">
      <h2>A few more numbers</h2>
      <div className={s.metricGrid}>
        {rows.map((row, i) => (
          <div
            key={row.code}
            className={`${s.metricTile} ${i === 0 ? s.metricTileAccent : ''}`}
          >
            <div className={s.tileTopRow}>
              <span>{row.code}</span>
            </div>
            <span className={s.metricValue}>{row.value}</span>
            <span className={s.metricLabel}>{row.label}</span>
            {typeof row.meterPct === 'number' && (
              <div className={s.miniMeter} aria-hidden="true">
                <div className={s.miniMeterFill} style={{ width: `${row.meterPct}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </SlideShell>
  );
}
