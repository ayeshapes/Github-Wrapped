'use client';

import { Download } from 'lucide-react';

export function DownloadButtons({ username, year }: { username: string; year: number }) {
  const base = `/api/card/${encodeURIComponent(username)}?year=${year}`;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={`${base}&variant=landscape`}
        download={`${username}-github-replay-${year}.png`}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[var(--accent)] px-4 text-[14px] font-semibold text-[var(--accent-ink)] transition hover:brightness-110 active:translate-y-px"
      >
        <Download size={15} strokeWidth={2} aria-hidden />
        Landscape (1200×630)
      </a>
      <a
        href={`${base}&variant=square`}
        download={`${username}-github-replay-${year}-square.png`}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-[var(--line-strong)] px-4 text-[14px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        <Download size={15} strokeWidth={2} aria-hidden />
        Square (1080×1080)
      </a>
    </div>
  );
}
