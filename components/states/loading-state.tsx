'use client';

import { useEffect, useState } from 'react';
import { Spinner } from '@/components/ui/spinner';

// The API route does everything inline in one 3–8s request — there's no
// job to poll, so this is deliberately just friendly, honest copy about
// what's happening right now, not a fake progress percentage.
const STATUS_MESSAGES = [
  'Fetching your repositories…',
  'Counting contributions and streaks…',
  'Weighing your favorite languages…',
  'Writing your personality…',
];

export function LoadingState({ username }: { username: string }) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(
      () => setMessageIndex((i) => Math.min(i + 1, STATUS_MESSAGES.length - 1)),
      1500,
    );
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Spinner size={28} />
      <p className="mt-6 font-mono text-[13px] text-text-secondary">@{username}</p>
      <p
        aria-live="polite"
        className="mt-2 min-h-[1.5em] text-[15px] text-text-primary transition-opacity"
      >
        {STATUS_MESSAGES[messageIndex]}
      </p>
      <p className="mt-8 text-[13px] text-text-muted">Usually takes a few seconds.</p>
    </div>
  );
}
