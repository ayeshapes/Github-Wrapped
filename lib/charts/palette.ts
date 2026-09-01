/**
 * A small, hand-picked qualitative palette for charts that show several
 * distinct series at once (e.g. a ranked list of languages or
 * frameworks) — as opposed to single-series charts (the heatmap, the
 * weekday/monthly bars), which use the user's own tier accent color
 * from `lib/og/tier-styles.ts` instead.
 *
 * Chosen to read clearly against the app's near-black story-slide
 * background (#17181c → #101114): saturated enough to tell apart at a
 * glance, but not neon/clashing, and ordered so the first few entries
 * (the common case — most lists only show 3-5 rows) are the most
 * visually distinct from one another.
 */
export const CHART_PALETTE = [
  '#60A5FA', // blue
  '#F472B6', // pink
  '#34D399', // emerald
  '#FBBF24', // amber
  '#A78BFA', // violet
  '#F87171', // red
  '#22D3EE', // cyan
  '#FB923C', // orange
] as const;

/** Cycles through the palette by index, so a list longer than the palette still gets a (repeating) color rather than throwing. */
export function paletteColor(index: number): string {
  return CHART_PALETTE[index % CHART_PALETTE.length];
}
