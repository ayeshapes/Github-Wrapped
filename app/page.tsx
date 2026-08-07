import { SiteHeader } from '@/components/site-header';
import { UsernameForm } from '@/components/landing/username-form';
import { HeatmapTexture } from '@/components/landing/heatmap-texture';

const PREVIEW_STEPS = [
  'Level',
  'Streak',
  'Languages',
  'Heatmap',
  'Stars & PRs',
  'Fun facts',
  'Personality',
];

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <HeatmapTexture />
      <SiteHeader />

      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <span className="mb-5 rounded-full border border-border bg-surface px-3 py-1 text-[12px] font-medium tracking-wide text-text-secondary">
          No login required
        </span>

        <h1 className="max-w-xl text-balance font-display text-[40px] font-semibold leading-[1.08] tracking-tight text-text-primary sm:text-[56px]">
          Your year on GitHub,
          <br />
          <span className="text-brand">wrapped.</span>
        </h1>

        <p className="mt-5 max-w-md text-balance text-[16px] leading-relaxed text-text-secondary">
          Enter a public GitHub username. We&apos;ll turn a year of commits into a
          developer level, coding streaks, favorite languages, and a card worth
          sharing.
        </p>

        <div className="mt-9 flex w-full flex-col items-center">
          <UsernameForm />
        </div>

        <ol className="mt-14 flex max-w-lg flex-wrap items-center justify-center gap-x-2 gap-y-2 text-[12px] text-text-muted">
          {PREVIEW_STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span className="font-mono text-text-muted">{step}</span>
              {i < PREVIEW_STEPS.length - 1 && (
                <span aria-hidden className="text-border">
                  /
                </span>
              )}
            </li>
          ))}
        </ol>
      </main>

      <footer className="px-6 pb-8 text-center text-[12px] text-text-muted">
        Public data only. Nothing is stored beyond a cached copy of your own wrapped.
      </footer>
    </div>
  );
}
