import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getTierStyle } from '@/lib/og/tier-styles';

export function LevelSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const style = getTierStyle(snapshot.level.tier);

  return (
    <SlideShell eyebrow={`@${snapshot.username}'s ${snapshot.year}`}>
      {/* Reaching a tier is the one "achievement" moment on this slide —
          the design system's stated exception to the neutral-analytics
          rule — so it gets a quiet green ring rather than a gray one. */}
      <div className="relative flex h-40 w-40 items-center justify-center rounded-full border border-white/15">
        <div
          className="absolute inset-0 rounded-full border-2 opacity-70"
          style={{ borderColor: 'var(--success)' }}
          aria-hidden
        />
        <span className="font-display text-[44px] font-semibold text-white">
          {snapshot.level.score}
        </span>
      </div>
      <h2 className="mt-7 font-display text-[28px] font-semibold text-white">{style.tier}</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-white/60">{style.description}</p>
    </SlideShell>
  );
}
