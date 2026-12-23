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
import s from '../annual-report.module.css';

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
      <h2>
        {achievements.length} badge{achievements.length === 1 ? '' : 's'} unlocked
      </h2>

      <div className={s.badgeGrid}>
        {achievements.map((badge) => {
          const Icon = BADGE_ICONS[badge.id] ?? Sparkles;
          return (
            <div key={badge.id} className={s.badgeCard}>
              {/* Bespoke Hexagonal Achievement Crest */}
              <span className={s.sealWrap} aria-hidden="true">
                <svg viewBox="0 0 44 44" className={s.sealHex}>
                  <polygon
                    points="22,2 40,12 40,32 22,42 4,32 4,12"
                    fill="var(--accent-soft)"
                    stroke="var(--accent)"
                    strokeWidth="1.5"
                  />
                </svg>
                <Icon size={17} strokeWidth={1.9} style={{ position: 'relative' }} />
              </span>
              <span className={s.badgeTitle}>{badge.label}</span>
              <span className={s.badgeDesc}>{badge.description}</span>
            </div>
          );
        })}
      </div>
    </SlideShell>
  );
}
