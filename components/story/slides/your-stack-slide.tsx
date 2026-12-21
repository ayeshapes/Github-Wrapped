import { SlideShell, EmptyChapterNote } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

const MAX_LANGUAGE_ROWS = 5;
const MAX_FRAMEWORK_ROWS = 5;

interface RankedRow {
  label: string;
  value: number;
  displayValue: string;
}

function RankedBars({
  title,
  rows,
  scaleMax,
  emptyMessage,
}: {
  title: string;
  rows: RankedRow[];
  scaleMax: number;
  emptyMessage: string;
}) {
  return (
    <div className={s.stackCard}>
      <p className={s.stackCardTitle}>{title}</p>
      {rows.length === 0 ? (
        <p className={s.leadCopy}>{emptyMessage}</p>
      ) : (
        <div className={s.rankList}>
          {rows.map((row, i) => (
            <div key={row.label} className={s.rankRow}>
              <span className={s.rankName}>
                <span
                  className={s.rankDot}
                  style={{ background: i === 0 ? 'var(--accent)' : 'var(--quiet)' }}
                  aria-hidden
                />
                {row.label}
              </span>
              <div className={s.rankTrack}>
                <div
                  className={s.rankFill}
                  style={{
                    width: `${scaleMax > 0 ? Math.max((row.value / scaleMax) * 100, 1.5) : 0}%`,
                    background: i === 0 ? 'var(--accent)' : 'var(--quiet)',
                  }}
                />
              </div>
              <span className={s.rankVal}>{row.displayValue}</span>
            </div>
          ))}
        </div>
      )}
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
      displayValue: `${Number(percent).toFixed(1)}%`,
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
        <EmptyChapterNote
          label="Not enough data"
          title="No languages or frameworks detected"
          detail="Public package manifests and repository language stats will appear here when available."
        />
      </SlideShell>
    );
  }

  const maxFrameworks = frameworkRows.length
    ? Math.max(...frameworkRows.map((row) => row.value))
    : 1;

  return (
    <SlideShell eyebrow="Your stack">
      <h2>What you build with</h2>
      <div className={`${s.split} ${s.splitTop}`} style={{ marginTop: 24 }}>
        {/* Languages always use the true 0–100% scale so they match the Languages slide exactly. */}
        <RankedBars
          title="Languages (share of code)"
          rows={languageRows}
          scaleMax={100}
          emptyMessage="No public language data returned."
        />
        <RankedBars
          title="Frameworks (repos detected in)"
          rows={frameworkRows}
          scaleMax={maxFrameworks}
          emptyMessage="No framework manifests (like package.json) detected in public repos."
        />
      </div>
    </SlideShell>
  );
}
