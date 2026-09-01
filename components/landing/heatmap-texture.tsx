/**
 * A quiet echo of the product's own commit heatmap, used as background
 * texture on the landing hero. Deliberately grayscale and low-opacity —
 * this is atmosphere, not a chart, so it stays out of brand-color
 * territory and out of the way of the real data the app generates.
 */
export function HeatmapTexture() {
  const cols = 24;
  const rows = 7;
  // Deterministic pseudo-random so server and client render the same markup.
  let seed = 42;
  function next() {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  }

  const cells = Array.from({ length: cols * rows }, () => next());

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 flex justify-center overflow-hidden opacity-[0.5] dark:opacity-[0.35]"
      style={{
        maskImage: 'linear-gradient(to bottom, black, transparent 85%)',
        WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 85%)',
      }}
    >
      <div
        className="grid gap-[5px] pt-10"
        style={{ gridTemplateColumns: `repeat(${cols}, 10px)` }}
      >
        {cells.map((v, i) => (
          <div
            key={i}
            className="h-[10px] w-[10px] rounded-[2px]"
            style={{ background: 'var(--chart-2)', opacity: v > 0.8 ? 0.9 : v > 0.55 ? 0.5 : v > 0.3 ? 0.22 : 0.08 }}
          />
        ))}
      </div>
    </div>
  );
}
