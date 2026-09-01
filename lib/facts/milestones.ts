/**
 * Assembles a chronological "milestone narrative" timeline — GitHub
 * timeline (milestone narrative) ticket. A pure function over
 * already-fetched/derived data, no GitHub calls of its own, following the
 * same shape as `lib/facts/achievements.ts` (declare candidates, filter to
 * the ones with real data, render copy) and the same graceful-degradation
 * posture as `repoAge` / `growth.repos` in assemble-snapshot.ts: every
 * field on `MilestoneInput` is nullable, and a milestone simply doesn't
 * appear if its date isn't available yet, rather than being faked.
 *
 * Per the ticket, this stitches together dates from sources that don't
 * currently travel together:
 *
 * - `streak.longestStartDate` — ALREADY available today (comes straight
 *   off `calendarStats.streak`), so this is the one milestone that
 *   renders right now with zero new plumbing.
 * - `topRepo.createdAt` — blocked on the exact same gap #h14 already
 *   documents in lib/github/repo-classifier.ts: `repo-languages.ts`
 *   doesn't select `createdAt` per repo yet. Once #h14 lands and wires
 *   that field into `repoAge`, this timeline gets it for free — no
 *   separate fetch needed, same field, two consumers.
 * - `accountCreatedAt` — needs one new field (`createdAt`) added to
 *   whatever query already fetches the viewer/user (e.g. alongside the
 *   query in repo-languages.ts). Cheap: a single scalar on a query that
 *   already runs, not a new round trip.
 * - `firstStar` — the expensive one flagged in the ticket. GitHub has no
 *   "when did I get my Nth star" field; the only way to get a star date
 *   is `stargazers(orderBy: STARRED_AT)` per repo, which is too costly to
 *   run across every repo (same reasoning `assemble-snapshot.ts` already
 *   uses to leave `growth.stars` out entirely). The scoped-down version
 *   that's actually affordable: run that query for the single top repo
 *   only (one extra call, not N), answering "when did your most-starred
 *   project get its first star" rather than "when did you get your
 *   first star ever". `MilestoneInput.firstStar` is shaped for exactly
 *   that scoped-down answer — left `null` until that one query exists.
 */

export interface MilestoneInput {
  /** ISO 8601 GitHub account creation date, or `null` until it's fetched (see module doc comment). */
  accountCreatedAt: string | null;
  topRepo: {
    name: string;
    /** ISO 8601, or `null` until #h14 wires `createdAt` into `repoLanguageStats.repos`. */
    createdAt: string | null;
  } | null;
  /**
   * First star on the single most-starred repo (not account-wide — see
   * module doc comment). `null` when not fetched, or when the top repo
   * has zero stars.
   */
  firstStar: { repoName: string; starredAt: string } | null;
  streak: {
    longest: number;
    longestStartDate: string | null;
    longestEndDate: string | null;
  };
}

export interface TimelineMilestone {
  /** Stable, kebab-case identifier — React key, not shown to the user. */
  id: string;
  /** ISO 8601 timestamp this milestone is anchored to. */
  date: string;
  label: string;
  description: string;
}

interface MilestoneCandidate {
  id: string;
  date: string | null | undefined;
  render: () => { label: string; description: string };
}

function isValidDate(date: string | null | undefined): date is string {
  return typeof date === 'string' && !Number.isNaN(new Date(date).getTime());
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Builds the ordered timeline from whatever milestone data is actually
 * available. Never throws on missing/malformed dates — those candidates
 * are just dropped. Returned milestones are sorted oldest-first.
 */
export function generateTimeline(input: MilestoneInput): TimelineMilestone[] {
  const candidates: MilestoneCandidate[] = [
    {
      id: 'account-created',
      date: input.accountCreatedAt,
      render: () => ({
        label: 'Joined GitHub',
        description: 'Where the story starts.',
      }),
    },
    {
      id: 'top-repo-created',
      date: input.topRepo?.createdAt,
      render: () => ({
        label: `Started ${input.topRepo!.name}`,
        description: 'Your most-starred project was born.',
      }),
    },
    {
      id: 'first-star',
      date: input.firstStar?.starredAt,
      render: () => ({
        label: 'First star',
        description: `${input.firstStar!.repoName} earned its first star.`,
      }),
    },
    {
      id: 'longest-streak',
      date: input.streak.longest > 0 ? input.streak.longestStartDate : null,
      render: () => ({
        label: `${input.streak.longest}-day streak began`,
        description: isValidDate(input.streak.longestEndDate)
          ? `Ran through ${formatShortDate(input.streak.longestEndDate)}.`
          : 'Your longest contribution streak.',
      }),
    },
  ];

  return candidates
    .filter((candidate): candidate is MilestoneCandidate & { date: string } => isValidDate(candidate.date))
    .map((candidate) => ({ id: candidate.id, date: candidate.date, ...candidate.render() }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}
