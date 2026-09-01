import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

function formatMilestoneDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * GitHub timeline (milestone narrative) — a horizontally scrollable row
 * of dated milestones (account creation, top repo's creation, first
 * star, longest streak, ...), whichever of those `assembleWrappedSnapshot`
 * actually had the data for (see the doc comment on `WrappedSnapshot.timeline`).
 *
 * story-reveal.tsx gates this slide on `snapshot.timeline.length > 0` the
 * same way it gates AchievementsSlide/NewVsMaintainedSlide, so by the
 * time this renders there's always at least one milestone — no empty
 * state to design for here.
 */
export function TimelineSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { timeline } = snapshot;

  return (
    <SlideShell eyebrow="Your timeline">
      <p className="text-[13px] uppercase tracking-wide text-white/40">Milestones along the way</p>
      <h2 className="mt-2 text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        How your story unfolded
      </h2>

      <div className="mt-8 w-full overflow-x-auto pb-2">
        <div className="relative flex min-w-max items-start gap-8 px-1">
          <div
            className="pointer-events-none absolute left-[7px] right-0 top-[7px] h-px bg-white/15"
            aria-hidden="true"
          />
          {timeline.map((milestone) => (
            <div key={milestone.id} className="relative flex w-[150px] flex-shrink-0 flex-col items-start">
              <span
                className="h-[15px] w-[15px] flex-shrink-0 rounded-full border-2 border-white bg-[#101114]"
                aria-hidden="true"
              />
              <span className="mt-3 text-[11px] uppercase tracking-wide text-white/40">
                {formatMilestoneDate(milestone.date)}
              </span>
              <span className="mt-1 text-[14px] font-semibold leading-snug text-white">{milestone.label}</span>
              <span className="mt-1 text-[12px] leading-snug text-white/50">{milestone.description}</span>
            </div>
          ))}
        </div>
      </div>

      {timeline.length > 2 && <p className="mt-6 text-[12px] text-white/30">Scroll for more →</p>}
    </SlideShell>
  );
}
