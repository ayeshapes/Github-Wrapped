import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function LanguageEvolutionSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const evolution = snapshot.languages.evolution.filter((entry) => entry.topLanguage !== null);

  if (evolution.length === 0) {
    return (
      <SlideShell eyebrow="Language evolution">
        <EmptyChapterNote
          label="Single snapshot"
          title="Not enough history yet"
          detail="Multi-year language shifts appear when repositories span more than one active year."
        />
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Language evolution">
      <div className={s.split}>
        <div className={s.splitLead}>
          <p className={s.eyebrowLabel}>By year</p>
          <h2>Your top language over time</h2>
          <p className={s.leadCopy}>
            The leading language across public repositories created or active each year.
          </p>
        </div>
        {/* Bespoke Metro-Line Route Track (switches to 2 compact columns when > 5 years to prevent scrolling) */}
        <div className={s.stackCard}>
          <p className={s.stackCardTitle}>Annual route</p>
          <ol
            className={s.routeTrack}
            data-cols={evolution.length > 5 ? '2' : undefined}
            style={
              evolution.length > 5
                ? { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0 24px', paddingLeft: 0 }
                : undefined
            }
            aria-label="Top language by year"
          >
            {evolution.map((entry, i) => {
              const isLatest = i === evolution.length - 1;
              return (
                <li
                  key={entry.year}
                  className={s.routeStop}
                  style={evolution.length > 5 ? { borderBottom: '1px solid var(--rule)' } : undefined}
                >
                  {evolution.length <= 5 && (
                    <span
                      className={`${s.routeNode} ${isLatest ? s.routeNodeActive : ''}`}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={s.rankName}
                    style={{ color: isLatest ? 'var(--accent)' : 'var(--quiet)' }}
                  >
                    {entry.year}
                  </span>
                  <span className={s.ledgerValue} style={{ fontSize: 17 }}>
                    {entry.topLanguage}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </SlideShell>
  );
}
