'use client';

import { Download } from 'lucide-react';

export function DownloadButtons({ username, year }: { username: string; year: number }) {
  const base = `/api/card/${encodeURIComponent(username)}?year=${year}`;

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <a
        href={`${base}&variant=landscape`}
        download={`${username}-github-wrapped-${year}.png`}
        className="flex items-center gap-2 rounded-[10px] bg-brand px-4 py-2.5 text-[14px] font-medium text-brand-ink transition-transform hover:brightness-110 active:scale-[0.98]"
      >
        <Download size={15} strokeWidth={2} aria-hidden />
        Landscape (1200×630)
      </a>
      <a
        href={`${base}&variant=square`}
        download={`${username}-github-wrapped-${year}-square.png`}
        className="flex items-center gap-2 rounded-[10px] border border-border px-4 py-2.5 text-[14px] font-medium text-text-secondary transition-colors hover:text-text-primary hover:bg-surface-2"
      >
        <Download size={15} strokeWidth={2} aria-hidden />
        Square (1080×1080)
      </a>
    </div>
  );
}
