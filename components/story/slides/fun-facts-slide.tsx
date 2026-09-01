import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

export function FunFactsSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  if (snapshot.funFacts.length === 0) {
    return (
      <SlideShell eyebrow="Fun facts">
        <p className="text-[16px] leading-relaxed text-white/60">
          Not enough public activity yet to generate fun facts — check back after a few more
          commits.
        </p>
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Fun facts">
      <ul className="flex w-full flex-col gap-4">
        {snapshot.funFacts.map((fact, i) => (
          <li key={i} className="text-[17px] leading-snug text-white">
            {fact}
          </li>
        ))}
      </ul>
    </SlideShell>
  );
}
