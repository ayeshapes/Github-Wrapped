import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getTierStyle } from '@/lib/og/tier-styles';

export function MonthlySlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { monthlyBreakdown, peakMonth, quietestMonth } = snapshot.activityPattern;

  if (monthlyBreakdown.length === 0) {
    return (
      <SlideShell eyebrow="Year in activity">
        <BigStat value="—" label="No activity recorded this year" />
      </SlideShell>
    );
  }

  const max = Math.max(...monthlyBreakdown.map((m) => m.totalContributions));
  const accent = getTierStyle(snapshot.level.tier).accent;

  return (
    <SlideShell eyebrow="Year in activity">
      <h2 className="text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        Your year, month by month
      </h2>

      <div className="mt-8 flex w-full items-end gap-1.5">
        {monthlyBreakdown.map((m) => (
          <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex h-24 w-full items-end">
              <div
                className="w-full rounded-t"
                style={{
                  height: `${max > 0 ? Math.max((m.totalContributions / max) * 100, 4) : 4}%`,
                  background: accent,
                  opacity: m.totalContributions > 0 ? Math.max(m.totalContributions / max, 0.35) : 0.15,
                }}
              />
            </div>
            <span className="text-[10px] text-white/40">{m.label}</span>
          </div>
        ))}
      </div>

      {(peakMonth || quietestMonth) && (
        <div className="mt-6 flex w-full justify-between text-[13px] text-white/60">
          {peakMonth && (
            <span>
              Busiest: <span className="text-white">{peakMonth.label}</span>
            </span>
          )}
          {quietestMonth && (
            <span>
              Quietest: <span className="text-white">{quietestMonth.label}</span>
            </span>
          )}
        </div>
      )}
    </SlideShell>
  );
}
