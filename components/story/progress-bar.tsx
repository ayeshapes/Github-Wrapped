'use client';

import { motion } from 'framer-motion';

/**
 * The story's signature chrome: segmented, brand-magenta progress that
 * fills as each slide plays. This is the one recurring place brand
 * color drives motion — everything inside the slides themselves stays
 * neutral, per the design system's "brand owns the interface, user
 * owns the content."
 */
export function ProgressBar({
  count,
  index,
  durationMs,
  paused,
}: {
  count: number;
  index: number;
  durationMs: number;
  paused: boolean;
}) {
  return (
    <div className="flex gap-1.5" role="tablist" aria-label="Story progress">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          role="tab"
          aria-selected={i === index}
          className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"
        >
          {i < index && <div className="h-full w-full bg-brand" />}
          {i === index && (
            <motion.div
              key={`${index}-${paused}`}
              className="h-full bg-brand"
              initial={{ width: '0%' }}
              animate={{ width: paused ? undefined : '100%' }}
              transition={paused ? { duration: 0 } : { duration: durationMs / 1000, ease: 'linear' }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
