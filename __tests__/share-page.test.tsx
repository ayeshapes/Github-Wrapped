import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import SharePage from '@/app/u/[username]/page';
import { cache } from '@/lib/cache';

/**
 * Closes out punch-list item #1: "/u/[username] 500 on Redis failure —
 * fix written, not re-verified." The try/catch inside getSnapshot()
 * (app/u/[username]/page.tsx) was never actually exercised against a
 * real cache failure before — the only failed attempt was a DNS error
 * against a placeholder Upstash URL, unrelated to whether the try/catch
 * itself works. This mocks lib/cache directly so the outage is real
 * from the page's point of view, with no network involved either way.
 */
vi.mock('@/lib/cache', () => ({
  cache: {
    get: vi.fn(),
    wrappedKey: (username: string, year: number) => `wrapped:${username.toLowerCase()}:${year}`,
  },
}));

const mockedCacheGet = vi.mocked(cache.get);

function makeParams(username: string) {
  return {
    params: Promise.resolve({ username }),
    searchParams: Promise.resolve({}),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('/u/[username] page — cache outage handling', () => {
  it('renders the empty state, not a crash, when the cache read throws', async () => {
    mockedCacheGet.mockRejectedValue(new Error('ECONNREFUSED: Redis is unreachable'));

    const element = await SharePage(makeParams('octocat'));
    render(element);

    expect(screen.getByText('No wrapped generated yet')).toBeInTheDocument();
    expect(mockedCacheGet).toHaveBeenCalledWith('wrapped:octocat:' + new Date().getUTCFullYear());
  });

  it('renders the empty state on a genuine cache miss (control case)', async () => {
    mockedCacheGet.mockResolvedValue(null);

    const element = await SharePage(makeParams('octocat'));
    render(element);

    expect(screen.getByText('No wrapped generated yet')).toBeInTheDocument();
  });

  it('renders the wrapped result when the cache read succeeds', async () => {
    mockedCacheGet.mockResolvedValue({
      username: 'octocat',
      personality: 'Ships fast, sleeps rarely.',
      level: { tier: 'Architect', score: 60 },
    } as never);

    const element = await SharePage(makeParams('octocat'));
    render(element);

    expect(screen.queryByText('No wrapped generated yet')).not.toBeInTheDocument();
    expect(screen.getByText(/octocat/)).toBeInTheDocument();
  });
});
