'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { groupIntoWeeks, intensityLevel, maxCountInWeeks } from '@/lib/og/heatmap-grid';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

const COLORS = ['#362a35', '#6b3453', '#9a3b6a', '#c64983', '#e83e8c'];
const number = new Intl.NumberFormat('en-US');
const date = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function paintCard(canvas: HTMLCanvasElement, snapshot: WrappedSnapshot) {
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser');
  const face = 'Arial, sans-serif';
  const mono = '"Courier New", monospace';
  const weeks = groupIntoWeeks(snapshot.heatmap);
  const peak = maxCountInWeeks(weeks);

  // Studio background + pink signal top bar.
  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, '#130f15');
  bg.addColorStop(1, '#1d161e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);
  ctx.fillStyle = '#e83e8c';
  ctx.fillRect(0, 0, 1200, 8);

  // Header brand + tier readout.
  ctx.fillRect(68, 66, 10, 10);
  ctx.font = `700 20px ${mono}`;
  ctx.fillText(`GITHUB REPLAY / ${snapshot.year}`, 90, 78);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c4b5c2';
  ctx.font = `600 18px ${mono}`;
  ctx.fillText(
    `${snapshot.level.tier.toUpperCase()} · ${snapshot.level.score}/100`,
    1132,
    78,
  );
  ctx.textAlign = 'left';

  ctx.fillStyle = '#f8f1f5';
  ctx.font = `700 44px ${face}`;
  ctx.fillText(`@${snapshot.username}`, 68, 148, 1064);
  ctx.strokeStyle = '#493a47';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, 176);
  ctx.lineTo(1132, 176);
  ctx.stroke();

  // Primary stats row: contributions, longest streak, top language.
  ctx.fillStyle = '#f8f1f5';
  ctx.font = `700 104px ${face}`;
  ctx.fillText(number.format(snapshot.totalContributions), 64, 294, 560);
  ctx.fillStyle = '#c4b5c2';
  ctx.font = `400 24px ${face}`;
  ctx.fillText(
    snapshot.totalContributions === 1 ? 'Public contribution' : 'Public contributions',
    68,
    336,
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#e83e8c';
  ctx.font = `700 54px ${face}`;
  ctx.fillText(
    `${number.format(snapshot.streak.longest)} ${snapshot.streak.longest === 1 ? 'day' : 'days'}`,
    840,
    274,
    260,
  );
  ctx.font = `400 20px ${face}`;
  ctx.fillStyle = '#c4b5c2';
  ctx.fillText('Longest streak', 840, 310);

  ctx.fillStyle = '#f8f1f5';
  ctx.font = `700 42px ${face}`;
  ctx.fillText(snapshot.languages.favorite ?? '—', 1132, 274, 260);
  ctx.font = `400 20px ${face}`;
  ctx.fillStyle = '#c4b5c2';
  ctx.fillText('Top language', 1132, 310);
  ctx.textAlign = 'left';

  // Heatmap plate.
  const step = Math.min(20, 1068 / Math.max(weeks.length, 53));
  weeks.forEach((week, column) => {
    week.forEach((day, row) => {
      if (!day) return;
      ctx.fillStyle = COLORS[intensityLevel(day.count, peak)];
      ctx.fillRect(68 + step * column, 378 + step * row, step - 3, step - 3);
    });
  });

  const first = snapshot.heatmap[0];
  const last = snapshot.heatmap.at(-1);
  const label =
    first && last
      ? `${date.format(new Date(first.date + 'T00:00:00Z'))} - ${date.format(new Date(last.date + 'T00:00:00Z'))}`
      : 'No activity calendar available';
  ctx.fillStyle = '#c4b5c2';
  ctx.font = `400 18px ${mono}`;
  ctx.fillText(label, 68, 566);
  ctx.textAlign = 'right';
  ctx.fillText('PUBLIC GITHUB ACTIVITY', 1132, 566);
}

export function ReplayCardButton({
  snapshot,
  className,
}: {
  snapshot: WrappedSnapshot;
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  async function download() {
    setPending(true);
    setMessage('');
    try {
      const canvas = document.createElement('canvas');
      paintCard(canvas, snapshot);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error('No PNG'))),
          'image/png',
        );
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${snapshot.username}-github-replay-${snapshot.year}.png`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setMessage('Could not make the card. Try again.');
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={download} disabled={pending}>
        <Download size={17} aria-hidden /> {pending ? 'Making card...' : 'Download recap card'}
      </button>
      {message && (
        <span role="alert" className="text-sm text-[var(--error)]">
          {message}
        </span>
      )}
    </>
  );
}
