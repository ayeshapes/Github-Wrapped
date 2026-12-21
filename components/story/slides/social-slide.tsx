import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function SocialSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { stars, forks, pullRequests, issues } = snapshot.social;
  const rows: [string, number, string, number][] = [];
  if (pullRequests)
    rows.push(['Pull requests opened', pullRequests.opened, 'merged', pullRequests.merged]);
  if (issues) rows.push(['Issues opened', issues.opened, 'closed', issues.closed]);
  return (
    <SlideShell eyebrow="Community">
      <h2>Your work, in public.</h2>
      <p className={s.scope}>Account totals to date, not just {snapshot.year}.</p>
      <dl className={s.communityTop}>
        <div>
          <dt>Stars earned</dt>
          <dd>{stars.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Forks</dt>
          <dd>{forks.toLocaleString()}</dd>
        </div>
      </dl>
      <dl className={s.countRows}>
        {rows.map(([label, opened, status, done]) => {
          const pct = opened > 0 ? Math.min(100, Math.round((done / opened) * 100)) : 0;
          return (
            <div key={label} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <dt>{label}</dt>
                <dd>
                  {opened.toLocaleString()}{' '}
                  <span>
                    {' '}
                    / {done.toLocaleString()} {status}
                  </span>
                </dd>
              </div>
              <div className={s.miniMeter} style={{ marginTop: 0 }} aria-hidden="true">
                <div className={s.miniMeterFill} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </dl>
    </SlideShell>
  );
}
