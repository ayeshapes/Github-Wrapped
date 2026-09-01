import { SlideShell } from '@/components/story/slide-shell';
import { formatStarsPerRepoCaption, formatPrMergeRateCaption } from '@/lib/level/impact-metrics';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

interface StatRow {
  value: string;
  label: string;
}

export function WeirdStatsSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const rows: StatRow[] = [];

  if (snapshot.buildingPace.daysPerRepo !== null) {
    rows.push({
      value: `1 / ${snapshot.buildingPace.daysPerRepo}d`,
      label: 'A new repo, on average',
    });
  }

  if (snapshot.social.starsPerRepo !== null) {
    rows.push({
      value: `${snapshot.social.starsPerRepo}`,
      label: formatStarsPerRepoCaption(snapshot.totalRepos),
    });
  }

  if (snapshot.social.prMergeRate !== null) {
    const caption = formatPrMergeRateCaption(snapshot.social.prMergeRateCapped);
    rows.push({
      value: `${snapshot.social.prMergeRate}%`,
      label: caption ?? 'Pull requests merged',
    });
  }

  if (rows.length === 0) {
    return (
      <SlideShell eyebrow="Odds and ends">
        <p className="text-[16px] leading-relaxed text-white/60">
          Not enough public activity yet for the extra stats.
        </p>
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Odds and ends">
      <h2 className="text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        A few more numbers
      </h2>
      <div className="mt-8 flex w-full flex-col gap-5">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-col items-center">
            <span className="font-display text-[36px] font-semibold text-white">{row.value}</span>
            <span className="mt-1 text-[13px] text-white/50">{row.label}</span>
          </div>
        ))}
      </div>
    </SlideShell>
  );
}
