import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import type { YearOverYearStat } from '@/lib/level/year-over-year';

function GrowthRow({ label, stat }: { label: string; stat: YearOverYearStat }) {
  const isUp = stat.deltaAbsolute > 0;
  const isFlat = stat.deltaAbsolute === 0;
  const arrow = isFlat ? '→' : isUp ? '↑' : '↓';
  const color = isFlat ? 'text-white/50' : isUp ? 'text-emerald-400' : 'text-rose-400';

  return (
    <div className="flex w-full items-center justify-between border-b border-white/10 py-3 last:border-b-0">
      <span className="text-[14px] text-white/70">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[20px] font-semibold text-white">{stat.current.toLocaleString()}</span>
        <span className={`text-[13px] ${color}`}>
          {arrow} {stat.deltaPercent === null ? 'new' : `${Math.abs(stat.deltaPercent)}%`}
        </span>
      </div>
    </div>
  );
}

export function GrowthSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { growth, year } = snapshot;

  if (growth.contributions.previous === 0 && growth.contributions.current === 0) {
    return (
      <SlideShell eyebrow="Compared to yourself">
        <BigStat value="—" label="Not enough history yet" />
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Compared to yourself">
      <p className="text-[13px] uppercase tracking-wide text-white/40">{year} vs. {year - 1}</p>
      <h2 className="mt-2 text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        How you&apos;ve grown
      </h2>

      <div className="mt-8 flex w-full flex-col">
        <GrowthRow label="Contributions" stat={growth.contributions} />
        {growth.repos && <GrowthRow label="Repos" stat={growth.repos} />}
      </div>
    </SlideShell>
  );
}
