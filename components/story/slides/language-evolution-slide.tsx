import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

export function LanguageEvolutionSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const evolution = snapshot.languages.evolution.filter((entry) => entry.topLanguage !== null);

  if (evolution.length === 0) {
    return (
      <SlideShell eyebrow="Language evolution">
        <BigStat value="—" label="Not enough history yet" />
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Language evolution">
      <h2 className="text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        Your top language over time
      </h2>
      <div className="mt-8 flex w-full flex-col gap-3">
        {evolution.map((entry) => (
          <div
            key={entry.year}
            className="flex items-center justify-between rounded-lg bg-white/5 px-4 py-3"
          >
            <span className="font-mono text-[13px] text-white/50">{entry.year}</span>
            <span className="text-[15px] text-white">{entry.topLanguage}</span>
          </div>
        ))}
      </div>
    </SlideShell>
  );
}
