import { SlideShell, BigStat } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { paletteColor } from '@/lib/charts/palette';

/** Cap each list so the slide stays readable — a 30-language polyglot doesn't need every entry, just the ones that define "your stack". */
const MAX_LANGUAGE_ROWS = 5;
const MAX_FRAMEWORK_ROWS = 5;

interface RankedRow {
  label: string;
  /** Raw value this row is ranked/scaled by (percent for languages, repo count for frameworks). */
  value: number;
  /** Pre-formatted string shown next to the bar. */
  displayValue: string;
}

function RankedBars({ title, rows }: { title: string; rows: RankedRow[] }) {
  if (rows.length === 0) return null;
  // Scale bars to this list's own max, not a shared one — languages (percent
  // of bytes) and frameworks (repo count) are different units, so a shared
  // scale would make one list's bars meaningless.
  const max = Math.max(...rows.map((row) => row.value));

  return (
    <div className="w-full">
      <p className="text-[13px] uppercase tracking-wide text-white/40">{title}</p>
      <div className="mt-3 flex flex-col gap-2.5">
        {rows.map((row, i) => (
          <div key={row.label} className="flex items-center gap-3">
            <span className="w-[104px] shrink-0 truncate text-[13px] text-white/70">{row.label}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${max > 0 ? (row.value / max) * 100 : 0}%`,
                  background: paletteColor(i),
                }}
              />
            </div>
            <span className="w-14 shrink-0 text-right text-[12px] text-white/50">{row.displayValue}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function YourStackSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { languages, frameworkCounts } = snapshot;

  const languageRows: RankedRow[] = Object.entries(languages.breakdown)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_LANGUAGE_ROWS)
    .map(([name, percent]) => ({
      label: name,
      value: percent,
      displayValue: `${percent}%`,
    }));

  const frameworkRows: RankedRow[] = Object.entries(frameworkCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_FRAMEWORK_ROWS)
    .map(([name, count]) => ({
      label: name,
      value: count,
      displayValue: `${count} repo${count === 1 ? '' : 's'}`,
    }));

  if (languageRows.length === 0 && frameworkRows.length === 0) {
    return (
      <SlideShell eyebrow="Your stack">
        <BigStat value="—" label="Not enough data yet" />
      </SlideShell>
    );
  }

  return (
    <SlideShell eyebrow="Your stack">
      <h2 className="text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        What you build with
      </h2>

      <div className="mt-8 flex w-full flex-col gap-8">
        <RankedBars title="Languages, by share of code" rows={languageRows} />
        <RankedBars title="Frameworks, by repos used in" rows={frameworkRows} />
      </div>
    </SlideShell>
  );
}
