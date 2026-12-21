'use client';

import { useId, useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { isValidGitHubUsername } from '@/lib/github/username';
import styles from './username-form.module.css';

const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;
const SAMPLE_HANDLES = ['ayeshapes', 'rehmanoncloud9'] as const;

export function UsernameForm() {
  const interactive = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const errorId = inputId + '-error';

  function navigateTo(username: string) {
    setError('');
    startTransition(() => router.push('/wrapped/' + encodeURIComponent(username)));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const username = value.trim().replace(/^@/, '');

    if (!isValidGitHubUsername(username)) {
      setError(
        !username
          ? 'Enter a GitHub username.'
          : username.length > 39
            ? 'Use a username with 39 characters or fewer.'
            : 'Use letters, numbers or single hyphens between them.',
      );
      inputRef.current?.focus();
      return;
    }

    navigateTo(username);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={styles.form}
      noValidate
      aria-busy={!interactive || pending}
    >
      <label className={styles.label} htmlFor={inputId}>
        GitHub username
      </label>
      <div className={styles.controls}>
        <div className={styles.field} data-invalid={Boolean(error) || undefined}>
          {!value.trimStart().startsWith('@') && (
            <span className={styles.prefix} aria-hidden="true">
              @
            </span>
          )}
          <input
            ref={inputRef}
            id={inputId}
            name="username"
            type="text"
            inputMode="text"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="octocat"
            value={value}
            disabled={!interactive}
            readOnly={pending}
            required
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
          />
        </div>
        {error && (
          <p id={errorId} role="alert" className={styles.error}>
            <CircleAlert size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        <button type="submit" disabled={!interactive || pending} className={styles.submit}>
          <span>{pending ? 'Opening recap…' : 'Generate recap'}</span>
          <ArrowRight size={18} strokeWidth={1.85} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.samples} aria-label="Try a sample profile">
        <span className={styles.samplesLabel}>Try:</span>
        {SAMPLE_HANDLES.map((handle, index) => (
          <span key={handle} className={styles.sampleItem}>
            {index > 0 && <span aria-hidden="true">·</span>}
            <button
              type="button"
              disabled={!interactive || pending}
              className={styles.sampleBtn}
              onClick={() => {
                setValue(handle);
                navigateTo(handle);
              }}
            >
              @{handle}
            </button>
          </span>
        ))}
      </div>
      <noscript>
        <p className={styles.error}>Enable JavaScript to generate your recap.</p>
      </noscript>
    </form>
  );
}
