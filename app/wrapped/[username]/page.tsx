'use client';

import { use, useCallback, useEffect, useState } from 'react';
import { LoadingState } from '@/components/states/loading-state';
import { ErrorState, type WrappedErrorKind } from '@/components/states/error-state';
import { StoryReveal } from '@/components/story/story-reveal';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

type State =
  | { status: 'loading' }
  | { status: 'error'; kind: WrappedErrorKind; message?: string }
  | { status: 'ready'; snapshot: WrappedSnapshot };

function errorKindForStatus(status: number): WrappedErrorKind {
  if (status === 400) return 'invalid';
  if (status === 404) return 'not-found';
  if (status === 429) return 'rate-limited';
  return 'server';
}

export default function WrappedPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const response = await fetch('/api/wrapped', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, year: new Date().getUTCFullYear() }),
      });

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        setState({
          status: 'error',
          kind: errorKindForStatus(response.status),
          message: body?.error,
        });
        return;
      }

      setState({ status: 'ready', snapshot: body as WrappedSnapshot });
    } catch {
      setState({
        status: 'error',
        kind: 'server',
        message: 'Couldn’t reach the server. Check your connection and try again.',
      });
    }
  }, [username]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.status === 'loading') {
    return <LoadingState username={username} />;
  }

  if (state.status === 'error') {
    return <ErrorState kind={state.kind} message={state.message} onRetry={load} />;
  }

  return <StoryReveal snapshot={state.snapshot} />;
}
