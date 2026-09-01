import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

export function TopRepoSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { topRepo } = snapshot;

  if (!topRepo) {
    return (
      <SlideShell eyebrow="Top repo">
        <BigStat value="—" label="No public repos yet" />
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Top repo">
      <p className="text-[13px] uppercase tracking-wide text-white/40">Your most-starred project</p>
      <h2 className="mt-2 text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        {topRepo.name}
      </h2>

      <div className="mt-8 flex w-full items-stretch justify-center gap-4">
        <div className="flex flex-1 flex-col items-center rounded-[12px] border border-white/10 px-4 py-6">
          <span className="font-display text-[32px] font-semibold text-white">
            {topRepo.stars.toLocaleString()}
          </span>
          <span className="mt-1 text-[13px] text-white/50">stars</span>
        </div>
        <div className="flex flex-1 flex-col items-center rounded-[12px] border border-white/10 px-4 py-6">
          <span className="font-display text-[32px] font-semibold text-white">
            {topRepo.forks.toLocaleString()}
          </span>
          <span className="mt-1 text-[13px] text-white/50">forks</span>
        </div>
      </div>

      {topRepo.primaryLanguage && (
        <p className="mt-6 text-[13px] text-white/50">
          Written mostly in <span className="text-white">{topRepo.primaryLanguage}</span>.
        </p>
      )}
    </SlideShell>
  );
}
