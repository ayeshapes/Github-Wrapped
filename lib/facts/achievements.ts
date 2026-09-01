/**
 * Deterministic, rule-based "achievements" (#h12) — no Claude call, no
 * randomness. Mirrors the `condition` / `render` definition pattern from
 * `lib/facts/fun-facts-generator.ts`: each badge is declared once as a pure
 * predicate over already-computed `WrappedSnapshot` stats plus a renderer
 * for its display copy, and `generateAchievements` just filters + maps.
 *
 * Unlike fun facts there's no `MAX_*` cap here — every badge the person
 * actually earned is shown, in the fixed order declared below (roughly
 * least-to-most impressive within each category), not a random/truncated
 * subset.
 */

export interface AchievementInput {
  longestStreak: number;
  totalContributions: number;
  languageCount: number;
  totalRepos: number;
  totalStars: number;
  totalForks: number;
  pullRequestsMerged: number;
  frameworkCount: number;
}

export interface Badge {
  /** Stable, kebab-case identifier — used as the React key and for icon lookup at render time. */
  id: string;
  label: string;
  description: string;
}

interface AchievementDefinition {
  condition: (input: AchievementInput) => boolean;
  render: (input: AchievementInput) => Badge;
}

const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    condition: (input) => input.totalStars >= 1,
    render: () => ({
      id: 'first-star',
      label: 'First Star',
      description: 'Someone starred one of your repos.',
    }),
  },
  {
    condition: (input) => input.totalForks >= 1,
    render: () => ({
      id: 'first-fork',
      label: 'First Fork',
      description: 'Someone forked one of your repos.',
    }),
  },
  {
    condition: (input) => input.totalRepos >= 10,
    render: (input) => ({
      id: 'ten-repos',
      label: 'Repo Collector',
      description: `${input.totalRepos} public repos and counting.`,
    }),
  },
  {
    condition: (input) => input.languageCount >= 5,
    render: (input) => ({
      id: 'five-languages',
      label: 'Polyglot',
      description: `Shipped code in ${input.languageCount} languages this year.`,
    }),
  },
  {
    condition: (input) => input.frameworkCount >= 5,
    render: (input) => ({
      id: 'five-frameworks',
      label: 'Framework Hopper',
      description: `${input.frameworkCount} different frameworks detected across your repos.`,
    }),
  },
  {
    condition: (input) => input.longestStreak >= 30,
    render: (input) => ({
      id: 'thirty-day-streak',
      label: '30-Day Streak',
      description: `A ${input.longestStreak}-day contribution streak.`,
    }),
  },
  {
    condition: (input) => input.pullRequestsMerged >= 10,
    render: (input) => ({
      id: 'ten-prs-merged',
      label: 'Merge Machine',
      description: `${input.pullRequestsMerged} pull requests merged.`,
    }),
  },
  {
    condition: (input) => input.totalContributions >= 1000,
    render: (input) => ({
      id: 'thousand-contributions',
      label: '1K Contributions',
      description: `${input.totalContributions.toLocaleString()} contributions this year.`,
    }),
  },
];

/** Returns only the badges `input` actually qualifies for — never a placeholder for unearned ones. */
export function generateAchievements(input: AchievementInput): Badge[] {
  return ACHIEVEMENT_DEFINITIONS.filter((def) => def.condition(input)).map((def) => def.render(input));
}
