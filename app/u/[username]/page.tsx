import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cache } from '@/lib/cache';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { getTierStyle } from '@/lib/og/tier-styles';
import { SiteHeader } from '@/components/site-header';
import { DownloadButtons } from '@/components/share/download-buttons';

interface PageProps {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ year?: string }>;
}

function resolveYear(raw: string | undefined): number {
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) ? parsed : new Date().getUTCFullYear();
}

async function getSnapshot(username: string, year: number) {
  try {
    return await cache.get<WrappedSnapshot>(cache.wrappedKey(username, year));
  } catch (error) {
    // A cache outage shouldn't 500 a public share page — treat it the
    // same as "nothing generated yet" and let the person regenerate.
    console.error('Failed to read cached wrapped snapshot', error);
    return null;
  }
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const year = resolveYear((await searchParams).year);
  const snapshot = await getSnapshot(username, year);

  const title = snapshot
    ? `@${username}'s GitHub Replay ${year} — ${snapshot.level.tier}`
    : `@${username}'s GitHub Replay ${year}`;
  const description = snapshot
    ? snapshot.personality
    : `See @${username}'s year on GitHub: developer level, streaks, favorite languages, and more.`;
  const imageUrl = `/api/card/${encodeURIComponent(username)}?variant=landscape&year=${year}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630 }],
      type: 'profile',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function SharePage({ params, searchParams }: PageProps) {
  const { username } = await params;
  const year = resolveYear((await searchParams).year);
  const snapshot = await getSnapshot(username, year);

  return (
    <div className="flex min-h-[100svh] flex-col bg-[var(--bg)] font-sans text-[var(--ink)]">
      <div className="mx-auto w-[min(calc(100%-2*var(--replay-gutter)),var(--replay-frame))]">
        <SiteHeader />
      </div>

      {!snapshot ? (
        <main className="mx-auto flex w-[min(calc(100%-2*var(--replay-gutter)),var(--replay-frame))] flex-1 items-center justify-center py-12">
          <div className="w-full max-w-xl rounded-[8px] border border-[var(--line)] border-l-[3px] border-l-[var(--accent)] bg-[var(--bg-2)] p-7 sm:p-9">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
              GitHub Replay · {year}
            </p>
            <h1 className="mt-3 text-[28px] font-semibold leading-[1.1] tracking-[-0.045em] text-[var(--ink)] sm:text-[36px]">
              No wrapped generated yet
            </h1>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--ink-2)]">
              We don&apos;t have a cached {year} recap for{' '}
              <strong className="font-semibold text-[var(--ink)]">@{username}</strong> right now.
              Generate a fresh replay from public GitHub activity in seconds.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href={`/wrapped/${encodeURIComponent(username)}`}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-[6px] bg-[var(--accent)] px-5 text-[15px] font-semibold text-[var(--accent-ink)] transition hover:brightness-110 active:translate-y-px"
              >
                Generate @{username}&apos;s recap
                <ArrowRight size={17} strokeWidth={1.85} aria-hidden />
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[var(--ink-2)] underline decoration-[var(--line-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)]"
              >
                Try another username
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <main className="mx-auto flex w-[min(calc(100%-2*var(--replay-gutter)),var(--replay-frame))] flex-1 flex-col items-start py-10 sm:py-14">
          <div className="flex w-full max-w-3xl flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
              <span className="h-1.5 w-1.5 rounded-[1px] bg-[var(--accent)]" aria-hidden />
              {getTierStyle(snapshot.level.tier).tier} · {snapshot.level.score}/100 · {year}
            </span>
            <h1 className="text-[32px] font-semibold leading-[1.05] tracking-[-0.055em] text-[var(--ink)] sm:text-[48px]">
              @{snapshot.username}&apos;s {year} Replay
            </h1>
            <p className="max-w-xl text-balance text-[16px] leading-relaxed text-[var(--ink-2)]">
              {snapshot.personality}
            </p>
          </div>

          <div className="mt-8 w-full max-w-3xl overflow-hidden rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-2)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/card/${encodeURIComponent(snapshot.username)}?variant=landscape&year=${year}`}
              alt={`@${snapshot.username}'s GitHub Replay ${year} share card`}
              width={1200}
              height={630}
              className="block w-full"
            />
          </div>

          <div className="mt-7 flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6">
            <DownloadButtons username={snapshot.username} year={year} />
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[var(--ink-2)] underline decoration-[var(--line-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)]"
            >
              Make your own replay
            </Link>
          </div>
        </main>
      )}
    </div>
  );
}
