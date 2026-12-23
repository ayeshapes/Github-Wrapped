import Link from 'next/link';
import { ArrowRight, RotateCw } from 'lucide-react';
import { ReportState } from './report-state';
import styles from './report-state.module.css';

export type WrappedErrorKind = 'invalid' | 'not-found' | 'rate-limited' | 'server';

const COPY: Record<WrappedErrorKind, { title: string; detail: string }> = {
  invalid: {
    title: 'Check the username.',
    detail: 'Use the handle from the GitHub profile, not the display name or profile link.',
  },
  'not-found': {
    title: 'No matching profile.',
    detail:
      'We couldn’t find that username on GitHub. Check the spelling or try another public profile.',
  },
  'rate-limited': {
    title: 'Give it a moment.',
    detail: 'There have been too many requests. Wait a little before trying again.',
  },
  server: {
    title: 'The report isn’t ready.',
    detail: 'We couldn’t load the GitHub activity this time. Wait a moment and try again.',
  },
};

// The route's public errors carry a few useful distinctions. Never display
// an arbitrary upstream diagnostic or request payload as user-facing copy.
function copyFor(kind: WrappedErrorKind, message = '') {
  const base = COPY[kind];
  if (kind === 'not-found') {
    const found = /^No GitHub user found for "([A-Za-z0-9-]{1,39})"\.?$/.exec(message);
    if (found)
      return {
        ...base,
        detail: `We couldn’t find @${found[1]} on GitHub. Check the spelling or try another public profile.`,
      };
  }
  if (kind !== 'server') return base;
  if (/check your connection/i.test(message)) {
    return {
      title: 'The connection dropped.',
      detail: 'Check your internet connection, then try loading your replay again.',
    };
  }
  if (/budget exhausted for this hour/i.test(message)) {
    return {
      title: 'GitHub’s hourly limit is reached.',
      detail: 'GitHub’s hourly request limit has been reached. Please try again later.',
    };
  }
  if (
    /not configured|site owner|service (?:is )?(?:temporarily )?unavailable|recap generation (?:is )?(?:temporarily )?unavailable/i.test(
      message,
    )
  ) {
    return {
      title: 'Recaps are unavailable.',
      detail: 'There’s a problem with the service, not your username. Please check back later.',
    };
  }
  return base;
}

export function ErrorState({
  kind,
  message,
  onRetry,
}: {
  kind: WrappedErrorKind;
  message?: string;
  onRetry?: () => void;
}) {
  const retryable = (kind === 'server' || kind === 'rate-limited') && Boolean(onRetry);
  const { title, detail } = copyFor(kind, message);

  return (
    <ReportState phase="error">
      <div role="alert">
        <h1 id="replay-state-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.description}>{detail}</p>
      </div>
      <div className={styles.actions}>
        {retryable ? (
          <button type="button" onClick={onRetry} className={styles.primary}>
            <RotateCw size={17} aria-hidden="true" /> Try again
          </button>
        ) : (
          <Link href="/" className={styles.primary}>
            {kind === 'invalid' || kind === 'not-found' ? 'Change username' : 'Back to start'}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        )}
      </div>
    </ReportState>
  );
}
