import { Flame } from 'lucide-react';
import { SlideShell, BigStat, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

function days(n: number): string {
  return n === 1 ? 'day' : 'days';
}

const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'narrow', timeZone: 'UTC' });

export function StreakSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { longest, current } = snapshot.streak;

  if (longest === 0) {
    return (
      <SlideShell eyebrow="Streak">
        <EmptyChapterNote
          label="Quiet stretch"
          title="No streak recorded yet this year"
          detail="A run of consecutive public contribution days will appear here once one starts."
        />
      </SlideShell>
    );
  }

  // Last 14 recorded days shown as a Duolingo-inspired connected bead chain.
  const recent14 = snapshot.heatmap.slice(-14);

  return (
    <SlideShell eyebrow="Streak">
      <div className={s.split}>
        <div className={s.splitLead}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
            aria-hidden="true"
          >
            <Flame size={22} strokeWidth={2} />
          </span>
          <BigStat value={longest} label={`${days(longest)} longest streak`} />
        </div>
        <div className={s.splitLead} style={{ width: '100%' }}>
          {recent14.length > 0 && (
            <div className={s.streakChain} aria-label="Latest 14 days activity chain">
              {recent14.map((entry) => (
                <div key={entry.date} className={s.streakNode} title={`${entry.date}: ${entry.count}`}>
                  <span
                    className={`${s.streakBead} ${entry.count > 0 ? s.streakBeadOn : ''}`}
                    aria-hidden="true"
                  />
                  <span className={s.streakDayLabel}>
                    {shortDay.format(new Date(entry.date + 'T00:00:00Z'))}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className={s.stackCard}>
            <p className={s.stackCardTitle}>Consistency snapshot</p>
            <div className={s.ledger}>
              <div className={s.ledgerRow}>
                <span className={s.ledgerLabel}>Current streak</span>
                <span className={s.ledgerValue}>
                  {current} {days(current)}
                </span>
              </div>
              {snapshot.activityPattern.mostProductiveDay && (
                <div className={s.ledgerRow}>
                  <span className={s.ledgerLabel}>Most productive day</span>
                  <span className={s.ledgerValue}>
                    {snapshot.activityPattern.mostProductiveDay}
                  </span>
                </div>
              )}
              <div className={s.ledgerRow}>
                <span className={s.ledgerLabel}>Active days</span>
                <span className={s.ledgerValue}>
                  {snapshot.activityPattern.activeDays.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SlideShell>
  );
}
