/**
 * #h17 — Highlight rotation. `highlight` previously always picked the
 * single top-ranked fun fact (`funFacts[0]`), so regenerating the same
 * user's wrapped for the same year always surfaced the identical line.
 *
 * This replaces that with a deterministic, weighted pick: still 100%
 * rule-based, no AI, no `Math.random()` — the same `facts` + `seed`
 * always return the same fact — but the choice now varies with `seed`
 * instead of being pinned to index 0 forever. Callers control freshness
 * by choosing what goes into `seed` (see the doc comment on `pickHighlight`).
 *
 * Weighted, not uniform: `generateFunFacts` already ranks facts
 * best-first, so a uniform pick would surface a weak fact exactly as
 * often as a great one. Weight decays by rank position instead, so the
 * rotation stays "usually the best fact, sometimes a different good
 * one" rather than "any fact, including the worst one, equally often".
 */

export interface HighlightOptions {
  /**
   * Per-rank weight decay, applied as `decay ** rankIndex`. Must be in
   * `(0, 1]`. Lower = more concentrated on the top-ranked fact(s);
   * `1` = uniform (no preference for rank at all). Default `0.6`, which
   * gives roughly a 45% / 27% / 16% / 10% / 6% split across 5 facts.
   */
  decay?: number;
}

/**
 * 32-bit FNV-1a string hash. Deterministic, dependency-free, and gives
 * plenty of spread for weighting a handful of buckets — a cryptographic
 * or higher-quality PRNG hash would be overkill for picking 1-of-5.
 */
function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Maps a 32-bit hash onto `[0, 1)`. */
function hashToUnitInterval(hash: number): number {
  return hash / 0x100000000;
}

/**
 * Picks one fact from `facts` (assumed already ranked best-first, as
 * `generateFunFacts` returns them). Deterministic in `seed`: call it
 * again with the exact same `facts` + `seed` and it returns the exact
 * same fact — this is a *pick*, not a shuffle-and-remember. Different
 * seeds land on different facts, weighted toward the front of the list.
 *
 * Good seed choices (caller's decision — this function is seed-agnostic):
 * - `${username}:${year}` alone reproduces the old always-#0 behavior
 *   for any facts list of length 1, and is still identical to
 *   regenerating with no rotation.
 * - `${username}:${year}:${new Date().toISOString().slice(0, 10)}` (a
 *   day-bucketed seed) gives a highlight that's stable within a day —
 *   so a page reload doesn't visibly flicker — but different tomorrow.
 * - `${username}:${year}:${requestId}` gives a different highlight on
 *   every single regeneration, if that's the desired freshness.
 *
 * Returns `null` for an empty list — callers decide the empty-state copy.
 */
export function pickHighlight(facts: string[], seed: string, options: HighlightOptions = {}): string | null {
  if (facts.length === 0) return null;
  if (facts.length === 1) return facts[0];

  const decay = options.decay ?? 0.6;
  const weights = facts.map((_, index) => decay ** index);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

  const roll = hashToUnitInterval(hashString(seed)) * totalWeight;

  let cumulative = 0;
  for (let i = 0; i < facts.length; i++) {
    cumulative += weights[i];
    if (roll < cumulative) return facts[i];
  }
  // Floating-point safety net — roll should never reach totalWeight, but
  // if it does (rounding at the boundary), fall back to the last fact
  // rather than returning undefined.
  return facts[facts.length - 1];
}
