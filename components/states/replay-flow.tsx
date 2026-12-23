'use client';

import { useEffect, useState } from 'react';
import { StoryReveal } from '@/components/story/story-reveal';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { LoadingState } from './loading-state';
import { ErrorState, type WrappedErrorKind } from './error-state';
import styles from './report-state.module.css';

type State =
  | { status: 'loading' }
  | { status: 'error'; kind: WrappedErrorKind; message?: string }
  | { status: 'ready'; snapshot: WrappedSnapshot };

function kindFor(status: number): WrappedErrorKind {
  if (status === 400) return 'invalid';
  if (status === 404) return 'not-found';
  if (status === 429) return 'rate-limited';
  return 'server';
}

export function ReplayFlow({ username }: { username: string }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function collect() {
      if (signal.aborted) return;
      try {
        const response = await fetch('/api/wrapped', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, year: new Date().getUTCFullYear() }),
          signal,
        });
        const body = await response.json().catch(() => null);
        if (signal.aborted) return;
        if (!response.ok) {
          setState({
            status: 'error',
            kind: kindFor(response.status),
            message: typeof body?.error === 'string' ? body.error : undefined,
          });
        } else if (!body || typeof body.username !== 'string') {
          setState({ status: 'error', kind: 'server' });
        } else {
          setState({ status: 'ready', snapshot: body as WrappedSnapshot });
        }
      } catch {
        if (signal.aborted) return;
        setState({
          status: 'error',
          kind: 'server',
          message: "Couldn't reach the server. Check your connection and try again.",
        });
      }
    }

    // A dev Strict Mode mount followed by immediate cleanup must not consume a
    // second API request. There is no timer or artificial minimum loading time.
    queueMicrotask(() => {
      void collect();
    });
    return () => controller.abort();
  }, [username, attempt]);

  if (state.status === 'loading') return <LoadingState username={username} />;
  if (state.status === 'error') {
    return (
      <ErrorState
        kind={state.kind}
        message={state.message}
        onRetry={() => {
          setState({ status: 'loading' });
          setAttempt((current) => current + 1);
        }}
      />
    );
  }
  return (
    <div className={styles.ready}>
      <StoryReveal snapshot={state.snapshot} />
    </div>
  );
}
