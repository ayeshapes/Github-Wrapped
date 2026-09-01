import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { paletteColor } from '@/lib/charts/palette';

export function LanguagesSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const entries = Object.entries(snapshot.languages.breakdown)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (!snapshot.languages.favorite || entries.length === 0) {
    return (
      <SlideShell eyebrow="Languages">
        <BigStat value="—" label="No public language data yet" />
        <p className="mt-4 text-[14px] text-white/50">
          Push some code to a public repo and this fills in fast.
        </p>
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Favorite language">
      <span className="font-display text-[44px] font-semibold text-white">
        {snapshot.languages.favorite}
      </span>

      <div className="mt-8 flex w-full flex-col gap-3">
        {entries.map(([name, percent], i) => (
          <div key={name} className="flex items-center gap-3">
            <span className="flex w-24 shrink-0 items-center gap-1.5 truncate text-left font-mono text-[12px] text-white/60">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: paletteColor(i) }}
                aria-hidden
              />
              {name}
            </span>
            <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.max(percent, 2)}%`, background: paletteColor(i) }}
              />
            </div>
            <span className="w-10 shrink-0 text-right font-mono text-[12px] text-white/40">
              {percent}%
            </span>
          </div>
        ))}
      </div>
    </SlideShell>
  );
}
