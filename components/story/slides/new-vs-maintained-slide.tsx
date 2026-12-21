import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function NewVsMaintainedSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { repoAge } = snapshot;

  if (!repoAge) return null;

  const { newRepoCount, maintainedRepoCount } = repoAge;

  if (newRepoCount === 0 && maintainedRepoCount === 0) {
    return (
      <SlideShell eyebrow="New and maintained">
        <EmptyChapterNote
          label={`${snapshot.year} repositories`}
          title="No repository pushes recorded yet"
          detail="New and kept-alive repository counts appear once a public repo receives pushes in this year."
        />
      </SlideShell>
    );
  }

  const total = newRepoCount + maintainedRepoCount;
  const newPct = total > 0 ? Math.round((newRepoCount / total) * 100) : 50;

  return (
    <SlideShell eyebrow="New and maintained">
      <div className={s.split}>
        <div className={s.splitLead}>
          <p className={s.eyebrowLabel}>Built and kept alive</p>
          <h2>How you split your focus</h2>
          <p className={s.leadCopy}>
            &ldquo;Kept alive&rdquo; means created before {snapshot.year} and still pushed to
            during it.
          </p>
        </div>
        <div style={{ width: '100%' }}>
          <div className={`${s.metricGrid} ${s.metricGrid2}`} style={{ marginTop: 0 }}>
            <div className={`${s.metricTile} ${s.metricTileAccent}`}>
              <span className={s.metricValue}>{newRepoCount.toLocaleString()}</span>
              <span className={s.metricLabel}>
                New repo{newRepoCount === 1 ? '' : 's'}
              </span>
            </div>
            <div className={s.metricTile}>
              <span className={s.metricValue}>{maintainedRepoCount.toLocaleString()}</span>
              <span className={s.metricLabel}>
                Older repo{maintainedRepoCount === 1 ? '' : 's'} kept alive
              </span>
            </div>
          </div>
          <div className={s.ratioBarWrap} aria-hidden="true">
            <div className={s.ratioBarLabels}>
              <span>
                New <strong>{newPct}%</strong>
              </span>
              <span>
                Maintained <strong>{100 - newPct}%</strong>
              </span>
            </div>
            <div className={s.ratioTrack}>
              <div className={s.ratioPrimary} style={{ width: `${newPct}%` }} />
              <div className={s.ratioSecondary} style={{ width: `${100 - newPct}%` }} />
            </div>
          </div>
        </div>
      </div>
    </SlideShell>
  );
}
