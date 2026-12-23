'use client';

import { useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { SlideShell } from '@/components/story/slide-shell';
import { getTierStyle } from '@/lib/og/tier-styles';
import { groupIntoWeeks, intensityLevel, maxCountInWeeks } from '@/lib/og/heatmap-grid';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import s from '../annual-report.module.css';

export function PersonalitySlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  const [copied, setCopied] = useState(false);
  const { tier } = getTierStyle(snapshot.level.tier);
  const weeks = groupIntoWeeks(snapshot.heatmap);
  const peak = maxCountInWeeks(weeks);
  const cells = Math.max(1, weeks.length);

  async function copyShareLink() {
    const sharePath = `/u/${encodeURIComponent(snapshot.username)}?year=${snapshot.year}`;
    const url = typeof window !== 'undefined' ? `${window.location.origin}${sharePath}` : sharePath;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <SlideShell eyebrow="Your personality">
      <div className={s.split}>
        <div className={s.splitLead}>
          <span className={s.finaleQuoteMark} aria-hidden="true">
            &ldquo;
          </span>
          <p className={s.finaleQuote}>{snapshot.personality}</p>
          <p className={s.leadCopy} style={{ marginTop: 8 }}>
            Ready to share? Download the PNG card or copy your recap link.
          </p>
        </div>

        <aside className={s.finaleCard} aria-label={`Recap summary card for @${snapshot.username}`}>
          <div className={s.finaleCardHead}>
            <span className={s.finaleCardBrand}>
              <i aria-hidden="true" />
              GitHub Replay / {snapshot.year}
            </span>
            <span className={s.finaleHandle}>@{snapshot.username}</span>
          </div>

          <div className={s.finaleStats}>
            <div className={s.finaleStat}>
              <strong>{snapshot.totalContributions.toLocaleString()}</strong>
              <span>Contributions</span>
            </div>
            <div className={s.finaleStat}>
              <strong>{snapshot.streak.longest.toLocaleString()}d</strong>
              <span>Longest streak</span>
            </div>
            <div className={s.finaleStat}>
              <strong>{snapshot.languages.favorite ?? '—'}</strong>
              <span>Top language</span>
            </div>
          </div>

          {weeks.length > 0 && (
            <svg
              viewBox={`0 0 ${cells * 10 - 2} 68`}
              className={s.chart}
              aria-hidden="true"
            >
              {weeks.map((week, w) =>
                week.map(
                  (day, d) =>
                    day && (
                      <rect
                        key={day.date}
                        x={w * 10}
                        y={d * 10}
                        width={8}
                        height={8}
                        rx={1.2}
                        data-level={intensityLevel(day.count, peak)}
                      />
                    ),
                ),
              )}
            </svg>
          )}

          <div className={s.finaleCardFoot}>
            <span className={s.finaleTier}>
              {tier} · {snapshot.level.score}/100
            </span>
            <button type="button" className={s.copyLinkBtn} onClick={copyShareLink}>
              {copied ? (
                <>
                  <Check size={14} aria-hidden /> Copied link
                </>
              ) : (
                <>
                  <Link2 size={14} aria-hidden /> Copy share link
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </SlideShell>
  );
}
