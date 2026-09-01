import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getTierStyle } from '@/lib/og/tier-styles';

export function WeekdaySlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { weekdayBreakdown, activeDays, activeDayPercent } = snapshot.activityPattern;

  if (weekdayBreakdown.length === 0 || weekdayBreakdown.every((d) => d.totalContributions === 0)) {
    return (
      <SlideShell eyebrow="When you code">
        <BigStat value="—" label="No activity recorded this year" />
      </SlideShell>
    );
  }

  const max = Math.max(...weekdayBreakdown.map((d) => d.totalContributions));
  const accent = getTierStyle(snapshot.level.tier).accent;

  return (
    <SlideShell eyebrow="When you code">
      <h2 className="text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        Your weekly rhythm
      </h2>

      <div className="mt-8 flex w-full items-end gap-2">
        {weekdayBreakdown.map((d) => (
          <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex h-24 w-full items-end">
              <div
                className="w-full rounded-t"
                style={{
                  height: `${max > 0 ? Math.max((d.totalContributions / max) * 100, 4) : 4}%`,
                  background: accent,
                  opacity: d.totalContributions > 0 ? Math.max(d.totalContributions / max, 0.35) : 0.15,
                }}
              />
            </div>
            <span className="text-[10px] text-white/40">{d.day.slice(0, 3)}</span>
          </div>
        ))}
      </div>

      {activeDayPercent !== null && (
        <p className="mt-6 text-[14px] text-white/60">
          Active on <span className="text-white">{activeDays}</span> days —{' '}
          <span className="text-white">{activeDayPercent}%</span> of the year.
        </p>
      )}
    </SlideShell>
  );
}
