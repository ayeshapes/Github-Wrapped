import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export function TimelineSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  return (
    <SlideShell eyebrow="Timeline">
      <h2>Milestones on record</h2>
      <p className={s.scope}>Key dates drawn from public account and repository history.</p>
      <ol className={s.timeline} aria-label="Milestones">
        {snapshot.timeline.map((milestone) => (
          <li key={milestone.id} className={s.milestone}>
            <time dateTime={milestone.date}>{dateFormat.format(new Date(milestone.date))}</time>
            <h3>{milestone.label}</h3>
            <p>{milestone.description}</p>
          </li>
        ))}
      </ol>
    </SlideShell>
  );
}
