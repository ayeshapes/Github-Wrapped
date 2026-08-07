import Link from 'next/link';
import { AlertTriangle, Clock, SearchX, ServerCrash } from 'lucide-react';
import type { ReactNode } from 'react';

export type WrappedErrorKind = 'invalid' | 'not-found' | 'rate-limited' | 'server';

const CONFIG: Record<
  WrappedErrorKind,
  { icon: ReactNode; title: string; defaultMessage: string; color: string }
> = {
  invalid: {
    icon: <AlertTriangle size={20} strokeWidth={1.75} />,
    title: 'That username doesn’t look right',
    defaultMessage: 'GitHub usernames only use letters, numbers, and single hyphens.',
    color: 'var(--error)',
  },
  'not-found': {
    icon: <SearchX size={20} strokeWidth={1.75} />,
    title: 'No GitHub account found',
    defaultMessage: 'Double check the spelling — this username doesn’t exist on GitHub.',
    color: 'var(--text-muted)',
  },
  'rate-limited': {
    icon: <Clock size={20} strokeWidth={1.75} />,
    title: 'Too many requests right now',
    defaultMessage: 'We’re sharing a GitHub API budget across everyone using this. Try again shortly.',
    color: 'var(--warning)',
  },
  server: {
    icon: <ServerCrash size={20} strokeWidth={1.75} />,
    title: 'Something went wrong',
    defaultMessage: 'GitHub or our servers hiccuped generating this wrapped. Try again in a moment.',
    color: 'var(--error)',
  },
};

export function ErrorState({
  kind,
  message,
  onRetry,
}: {
  kind: WrappedErrorKind;
  message?: string;
  onRetry?: () => void;
}) {
  const config = CONFIG[kind];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full border border-border"
        style={{ color: config.color }}
        aria-hidden
      >
        {config.icon}
      </div>
      <h1 className="mt-5 font-display text-[20px] font-semibold text-text-primary">
        {config.title}
      </h1>
      <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-text-secondary">
        {message || config.defaultMessage}
      </p>
      <div className="mt-7 flex items-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-[10px] bg-brand px-4 py-2.5 text-[14px] font-medium text-brand-ink transition-transform hover:brightness-110 active:scale-[0.98]"
          >
            Try again
          </button>
        )}
        <Link
          href="/"
          className="rounded-[10px] border border-border px-4 py-2.5 text-[14px] font-medium text-text-secondary transition-colors hover:text-text-primary hover:bg-surface-2"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
