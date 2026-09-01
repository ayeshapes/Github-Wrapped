import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import {
  groupIntoWeeks,
  takeRecentWeeks,
  maxCountInWeeks,
  intensityLevel,
  INTENSITY_LEVELS,
} from '@/lib/og/heatmap-grid';
import { getTierStyle } from '@/lib/og/tier-styles';

// Colored by the user's own tier accent (same accent the share card's
// mini heatmap uses — see components/MiniHeatmapGraphic.tsx) rather
// than flat grayscale, so the story view and the shareable card read
// as the same "developer color" instead of two different treatments.
const LEVEL_OPACITY = [0.1, 0.34, 0.58, 0.8, 1];

export function HeatmapSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const totalContributions = snapshot.heatmap.reduce((sum, d) => sum + d.count, 0);

  if (totalContributions === 0) {
    return (
      <SlideShell eyebrow="Contributions">
        <span className="font-display text-[44px] font-semibold text-white">0</span>
        <p className="mt-3 text-[14px] text-white/50">
          No public contributions recorded for {snapshot.year} yet.
        </p>
      </SlideShell>
    );
  }

  const weeks = takeRecentWeeks(groupIntoWeeks(snapshot.heatmap), 26);
  const max = maxCountInWeeks(weeks);
  const accent = getTierStyle(snapshot.level.tier).accent;

  return (
    <SlideShell eyebrow={`${snapshot.year} contributions`}>
      <span className="font-display text-[40px] font-semibold text-white">
        {totalContributions.toLocaleString()}
      </span>
      <p className="mb-6 mt-1 text-[13px] text-white/50">contributions, last 26 weeks</p>

      <div className="flex gap-[3px]">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((day, di) => {
              const level = day ? intensityLevel(day.count, max) : 0;
              return (
                <div
                  key={di}
                  className="h-[9px] w-[9px] rounded-[2px]"
                  style={{
                    background: level > 0 ? accent : 'white',
                    opacity: day ? LEVEL_OPACITY[level] : 0,
                    visibility: day ? 'visible' : 'hidden',
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <span className="sr-only">Intensity levels 0 to {INTENSITY_LEVELS}, colored by tier.</span>
    </SlideShell>
  );
}
