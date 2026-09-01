import {
  Star,
  GitFork,
  FolderGit2,
  Languages,
  Layers,
  Flame,
  GitPullRequest,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

/** Maps each badge id from lib/facts/achievements.ts to its icon — kept here rather than in the pure achievements module, which has no React/UI dependency. */
const BADGE_ICONS: Record<string, LucideIcon> = {
  'first-star': Star,
  'first-fork': GitFork,
  'ten-repos': FolderGit2,
  'five-languages': Languages,
  'five-frameworks': Layers,
  'thirty-day-streak': Flame,
  'ten-prs-merged': GitPullRequest,
  'thousand-contributions': Sparkles,
};

export function AchievementsSlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const { achievements } = snapshot;

  return (
    <SlideShell eyebrow="Achievements">
      <h2 className="text-balance font-display text-[26px] font-semibold text-white sm:text-[30px]">
        {achievements.length} badge{achievements.length === 1 ? '' : 's'} earned this year
      </h2>

      <div className="mt-8 grid w-full grid-cols-2 gap-3">
        {achievements.map((badge) => {
          const Icon = BADGE_ICONS[badge.id] ?? Sparkles;
          return (
            <div
              key={badge.id}
              className="flex flex-col items-start gap-2 rounded-[12px] border border-white/10 p-4"
            >
              <Icon size={20} strokeWidth={1.75} className="text-white" />
              <span className="text-[14px] font-semibold text-white">{badge.label}</span>
              <span className="text-[12px] leading-snug text-white/50">{badge.description}</span>
            </div>
          );
        })}
      </div>
    </SlideShell>
  );
}
