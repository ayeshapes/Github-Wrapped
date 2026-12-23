import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function TopRepoSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { topRepo } = snapshot;

  if (!topRepo) {
    return (
      <SlideShell eyebrow="Top repository">
        <EmptyChapterNote
          label="Standout project"
          title="No public repositories yet"
          detail="Your most-starred public project will be featured here."
        />
      </SlideShell>
    );
  }

  const total = topRepo.stars + topRepo.forks;
  const starPct = total > 0 ? Math.max(4, Math.min(96, (topRepo.stars / total) * 100)) : 50;

  return (
    <SlideShell eyebrow="Top repository">
      <div className={s.split}>
        <div className={s.splitLead}>
          <p className={s.eyebrowLabel}>Most-starred public project</p>
          <h2>{topRepo.name}</h2>
          {topRepo.primaryLanguage && (
            <p className={s.leadCopy}>
              Written mostly in <strong>{topRepo.primaryLanguage}</strong>.
            </p>
          )}
        </div>
        <div style={{ width: '100%' }}>
          <div className={`${s.metricGrid} ${s.metricGrid2}`} style={{ marginTop: 0 }}>
            <div className={`${s.metricTile} ${s.metricTileAccent}`}>
              <span className={s.metricValue}>{topRepo.stars.toLocaleString()}</span>
              <span className={s.metricLabel}>Stars</span>
            </div>
            <div className={s.metricTile}>
              <span className={s.metricValue}>{topRepo.forks.toLocaleString()}</span>
              <span className={s.metricLabel}>Forks</span>
            </div>
          </div>
          {total > 0 && (
            <div className={s.ratioBarWrap} aria-hidden="true">
              <div className={s.ratioBarLabels}>
                <span>
                  Stars <strong>{Math.round((topRepo.stars / total) * 100)}%</strong>
                </span>
                <span>
                  Forks <strong>{Math.round((topRepo.forks / total) * 100)}%</strong>
                </span>
              </div>
              <div className={s.ratioTrack}>
                <div className={s.ratioPrimary} style={{ width: `${starPct}%` }} />
                <div className={s.ratioSecondary} style={{ width: `${100 - starPct}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </SlideShell>
  );
}
