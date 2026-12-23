import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ReplayFlow } from '@/components/states/replay-flow';

vi.mock('@/components/story/story-reveal', () => ({
  StoryReveal: ({ snapshot }: { snapshot: { username: string } }) => (
    <h1>Replay: {snapshot.username}</h1>
  ),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Replay request handoff', () => {
  it('sends one initial POST even in Strict Mode; the ready chapter is rendered immediately', async () => {
    const fetcher = vi.fn().mockResolvedValue(json({ username: 'octocat' }));
    vi.stubGlobal('fetch', fetcher);
    render(
      <StrictMode>
        <ReplayFlow username="octocat" />
      </StrictMode>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('@octocat');
    expect(await screen.findByRole('heading', { name: 'Replay: octocat' })).toBeVisible();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      '/api/wrapped',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ username: 'octocat', year: new Date().getUTCFullYear() }),
      }),
    );
  });

  it('aborts the old request on leaving a handle and ignores a stale response', async () => {
    let finishOld!: (response: Response) => void;
    const fetcher = vi
      .fn()
      .mockReturnValueOnce(
        new Promise<Response>((resolve) => {
          finishOld = resolve;
        }),
      )
      .mockResolvedValueOnce(json({ username: 'second' }));
    vi.stubGlobal('fetch', fetcher);
    const { rerender } = render(<ReplayFlow key="first" username="first" />);
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    const signal = fetcher.mock.calls[0][1].signal as AbortSignal;
    rerender(<ReplayFlow key="second" username="second" />);
    expect(signal.aborted).toBe(true);
    await screen.findByRole('heading', { name: 'Replay: second' });
    await act(async () => finishOld(json({ username: 'first' })));
    expect(screen.getByRole('heading', { name: 'Replay: second' })).toBeVisible();
  });

  it('offers one specific recovery: retry an offline failure or fix a missing handle', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(json({ error: 'No GitHub user found for "missing".' }, 404));
    vi.stubGlobal('fetch', fetcher);
    render(<ReplayFlow username="missing" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your internet connection');
    expect(screen.queryByRole('link', { name: 'Change username' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'Change username' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('@missing');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
