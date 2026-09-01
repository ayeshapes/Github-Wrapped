import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

function days(n: number): string {
  return n === 1 ? 'day' : 'days';
}

export function StreakSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { longest, current } = snapshot.streak;

  if (longest === 0) {
    return (
      <SlideShell eyebrow="Streak">
        <BigStat value="—" label="No streak yet this year" />
        <p className="mt-4 text-[14px] text-white/50">
          A run of consecutive contribution days will show up here once you have one.
        </p>
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Streak">
      <BigStat value={longest} label={`day longest streak`} />
      {current > 0 && (
        <p className="mt-6 text-[14px] text-white/60">
          You&apos;re on a <span className="text-white">{current}-{days(current)}</span> streak
          right now.
        </p>
      )}
      {snapshot.activityPattern.mostProductiveDay && (
        <p className="mt-2 text-[14px] text-white/40">
          Most productive on {snapshot.activityPattern.mostProductiveDay}s.
        </p>
      )}
    </SlideShell>
  );
}
