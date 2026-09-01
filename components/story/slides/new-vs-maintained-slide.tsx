import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

export function NewVsMaintainedSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { repoAge } = snapshot;

  // repoAge is optional until repo-languages.ts selects createdAt per repo
  // (see the integration note in lib/github/repo-classifier.ts) — until
  // then there's nothing to show, so the slide renders nothing and
  // story-reveal should skip it, the same way it skips an empty
  // AchievementsSlide.
  if (!repoAge) return null;

  const { newRepoCount, maintainedRepoCount } = repoAge;

  if (newRepoCount === 0 && maintainedRepoCount === 0) {
    return (
      <SlideShell eyebrow="New vs. maintained">
        <BigStat value="—" label="No repo activity this year" />
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="New vs. maintained">
      <p className="text-[13px] uppercase tracking-wide text-white/40">This year, you built and kept building</p>

      <div className="mt-8 flex w-full items-stretch justify-center gap-4">
        <div className="flex flex-1 flex-col items-center rounded-[12px] border border-white/10 px-4 py-6">
          <span className="font-display text-[32px] font-semibold text-white">{newRepoCount}</span>
          <span className="mt-1 text-[13px] text-white/50">new repo{newRepoCount === 1 ? '' : 's'}</span>
        </div>
        <div className="flex flex-1 flex-col items-center rounded-[12px] border border-white/10 px-4 py-6">
          <span className="font-display text-[32px] font-semibold text-white">{maintainedRepoCount}</span>
          <span className="mt-1 text-[13px] text-white/50">
            older repo{maintainedRepoCount === 1 ? '' : 's'} kept alive
          </span>
        </div>
      </div>

      <p className="mt-6 text-[13px] text-white/50">
        &ldquo;Kept alive&rdquo; means created before this year but still pushed to during it — not just left sitting there.
      </p>
    </SlideShell>
  );
}
