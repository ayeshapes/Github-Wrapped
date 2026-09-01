import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

export function SocialSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { stars, forks } = snapshot.social;

  return (
    <SlideShell eyebrow="Community">
      <div className="flex w-full items-stretch justify-center gap-4">
        <div className="flex flex-1 flex-col items-center rounded-[12px] border border-white/10 px-4 py-6">
          <span className="font-display text-[36px] font-semibold text-white">
            {stars.toLocaleString()}
          </span>
          <span className="mt-1 text-[13px] text-white/50">stars earned</span>
        </div>
        <div className="flex flex-1 flex-col items-center rounded-[12px] border border-white/10 px-4 py-6">
          <span className="font-display text-[36px] font-semibold text-white">
            {forks.toLocaleString()}
          </span>
          <span className="mt-1 text-[13px] text-white/50">forks</span>
        </div>
      </div>
      {/* Pull-request counts aren't fetched yet (see lib/level/score.ts) —
          say so plainly rather than pretending a stat exists. */}
      <p className="mt-6 text-[12px] text-white/35">Pull request stats are coming soon.</p>
    </SlideShell>
  );
}
