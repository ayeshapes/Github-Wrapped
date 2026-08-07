/**
 * Small template engine for the "fun facts" section of a wrapped
 * snapshot. Each template knows two things: whether it applies to a
 * given stats object (`condition`), and how to render itself once it
 * does (`render`). `generateFunFacts` runs every template, keeps the
 * ones that apply, and returns up to `maxFacts` rendered strings.
 *
 * Deliberately just plain data in, plain strings out — no i18n, no
 * markup — so this can be called from an API route, a cron job, or a
 * test without any rendering context.
 */

/**
 * The subset of a wrapped snapshot's computed stats this generator can
 * draw on. Every field is optional: a template can only fire if its
 * inputs are actually present, so partial stats (e.g. a fresh account
 * with no stars yet) just get fewer facts, not broken ones.
 */
export interface FunFactsInput {
  totalRepos?: number;
  totalStars?: number;
  totalForks?: number;
  totalContributions?: number;
  favoriteLanguage?: string | null;
  languageCount?: number;
  longestStreak?: number;
  currentStreak?: number;
  frameworks?: string[];
  peakHourLabel?: string | null;
  mostProductiveDay?: string | null;
  oldestRepoYear?: number | null;
  pullRequestsMerged?: number;
  issuesClosed?: number;
}

export interface FunFactTemplate {
  id: string;
  condition: (stats: FunFactsInput) => boolean;
  render: (stats: FunFactsInput) => string;
}

export const FUN_FACT_TEMPLATES: FunFactTemplate[] = [
  {
    id: 'total-repos',
    condition: (s) => typeof s.totalRepos === 'number' && s.totalRepos > 0,
    render: (s) =>
      `You created ${s.totalRepos} ${s.totalRepos === 1 ? 'repository' : 'repositories'}.`,
  },
  {
    id: 'total-stars',
    condition: (s) => typeof s.totalStars === 'number' && s.totalStars > 0,
    render: (s) =>
      `Your work earned ${s.totalStars!.toLocaleString()} ${s.totalStars === 1 ? 'star' : 'stars'}.`,
  },
  {
    id: 'total-forks',
    condition: (s) => typeof s.totalForks === 'number' && s.totalForks > 0,
    render: (s) =>
      `People forked your repos ${s.totalForks} ${s.totalForks === 1 ? 'time' : 'times'}.`,
  },
  {
    id: 'total-contributions',
    condition: (s) => typeof s.totalContributions === 'number' && s.totalContributions > 0,
    render: (s) => `You made ${s.totalContributions!.toLocaleString()} contributions this year.`,
  },
  {
    id: 'favorite-language',
    condition: (s) => Boolean(s.favoriteLanguage),
    render: (s) => `${s.favoriteLanguage} was your language of choice.`,
  },
  {
    id: 'language-count',
    condition: (s) => typeof s.languageCount === 'number' && s.languageCount > 1,
    render: (s) => `You wrote code in ${s.languageCount} different languages.`,
  },
  {
    id: 'longest-streak',
    condition: (s) => typeof s.longestStreak === 'number' && s.longestStreak >= 3,
    render: (s) => `Your longest coding streak was ${s.longestStreak} days in a row.`,
  },
  {
    id: 'current-streak',
    condition: (s) => typeof s.currentStreak === 'number' && s.currentStreak >= 3,
    render: (s) => `You're on a ${s.currentStreak}-day streak right now — keep it going.`,
  },
  {
    id: 'frameworks',
    condition: (s) => Boolean(s.frameworks && s.frameworks.length > 0),
    render: (s) => {
      const list = s.frameworks!;
      if (list.length === 1) return `You built with ${list[0]}.`;
      const last = list[list.length - 1];
      const rest = list.slice(0, -1).join(', ');
      return `You built with ${rest} and ${last}.`;
    },
  },
  {
    id: 'peak-hour',
    condition: (s) => Boolean(s.peakHourLabel),
    render: (s) => s.peakHourLabel!,
  },
  {
    id: 'most-productive-day',
    condition: (s) => Boolean(s.mostProductiveDay),
    render: (s) => `${s.mostProductiveDay} was your most productive day of the week.`,
  },
  {
    id: 'oldest-repo-year',
    condition: (s) => typeof s.oldestRepoYear === 'number',
    render: (s) => `Your oldest active repo dates back to ${s.oldestRepoYear}.`,
  },
  {
    id: 'pull-requests-merged',
    condition: (s) => typeof s.pullRequestsMerged === 'number' && s.pullRequestsMerged > 0,
    render: (s) =>
      `You got ${s.pullRequestsMerged} pull ${s.pullRequestsMerged === 1 ? 'request' : 'requests'} merged.`,
  },
  {
    id: 'issues-closed',
    condition: (s) => typeof s.issuesClosed === 'number' && s.issuesClosed > 0,
    render: (s) => `You closed ${s.issuesClosed} ${s.issuesClosed === 1 ? 'issue' : 'issues'}.`,
  },
];

/**
 * Runs every template against `stats`, keeps the ones whose `condition`
 * passes, renders them, and returns at most `maxFacts` (in template
 * declaration order — the templates are already ordered roughly by how
 * compelling they tend to be, repos/stars first, drier facts last).
 */
export function generateFunFacts(stats: FunFactsInput, maxFacts = 5): string[] {
  return FUN_FACT_TEMPLATES.filter((t) => t.condition(stats))
    .slice(0, maxFacts)
    .map((t) => t.render(stats));
}
