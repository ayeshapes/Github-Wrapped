import type { Metadata } from 'next';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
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
    ? `@${username}'s GitHub Wrapped ${year} — ${snapshot.level.tier}`
    : `@${username}'s GitHub Wrapped ${year}`;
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
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      {!snapshot ? (
        <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border text-text-muted">
            <Sparkles size={20} strokeWidth={1.75} />
          </div>
          <h1 className="mt-5 font-display text-[20px] font-semibold text-text-primary">
            No wrapped generated yet
          </h1>
          <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-text-secondary">
            @{username} hasn&apos;t generated a {year} GitHub Wrapped — or it&apos;s expired from
            the cache. Generate one to create a share card.
          </p>
          <Link
            href={`/wrapped/${encodeURIComponent(username)}`}
            className="mt-6 rounded-[10px] bg-brand px-4 py-2.5 text-[14px] font-medium text-brand-ink transition-transform hover:brightness-110 active:scale-[0.98]"
          >
            Generate @{username}&apos;s wrapped
          </Link>
        </main>
      ) : (
        <main className="flex flex-1 flex-col items-center px-6 pb-16 pt-4 text-center">
          <span className="rounded-full border border-border bg-surface px-3 py-1 text-[12px] font-medium text-text-secondary">
            {getTierStyle(snapshot.level.tier).tier} · {snapshot.level.score}/100
          </span>
          <h1 className="mt-4 font-display text-[28px] font-semibold text-text-primary">
            @{snapshot.username}&apos;s {year} Wrapped
          </h1>
          <p className="mt-2 max-w-md text-balance text-[14px] leading-relaxed text-text-secondary">
            {snapshot.personality}
          </p>

          <div className="mt-8 w-full max-w-2xl overflow-hidden rounded-[12px] border border-border shadow-soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/card/${encodeURIComponent(snapshot.username)}?variant=landscape&year=${year}`}
              alt={`@${snapshot.username}'s GitHub Wrapped ${year} share card`}
              width={1200}
              height={630}
              className="w-full"
            />
          </div>

          <div className="mt-7">
            <DownloadButtons username={snapshot.username} year={year} />
          </div>

          <Link
            href="/"
            className="mt-10 text-[13px] text-text-secondary underline decoration-border underline-offset-4 hover:text-brand"
          >
            Make your own GitHub Wrapped
          </Link>
        </main>
      )}
    </div>
  );
}
