'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Terminal } from 'lucide-react';
import { isValidGitHubUsername } from '@/lib/github/username';

export function UsernameForm() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const username = value.trim().replace(/^@/, '');

    if (!username) {
      setError('Enter a GitHub username to get started.');
      return;
    }
    if (!isValidGitHubUsername(username)) {
      setError('That doesn’t look like a valid GitHub username.');
      return;
    }

    setError(null);
    router.push(`/wrapped/${encodeURIComponent(username)}`);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md" noValidate>
      <div
        className={`flex items-center gap-2 rounded-[12px] border bg-surface pl-4 pr-1.5 py-1.5 shadow-soft transition-colors ${
          error ? 'border-error' : 'border-border focus-within:border-brand'
        }`}
      >
        <Terminal size={18} className="shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
        <input
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="your-github-username"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
          }}
          aria-label="GitHub username"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'username-error' : undefined}
          className="min-w-0 flex-1 bg-transparent py-2 text-[15px] font-mono text-text-primary placeholder:text-text-muted outline-none"
        />
        <button
          type="submit"
          className="flex shrink-0 items-center gap-1.5 rounded-[9px] bg-brand px-4 py-2.5 text-[14px] font-medium text-brand-ink transition-transform hover:brightness-110 active:scale-[0.98]"
        >
          Generate
          <ArrowRight size={15} strokeWidth={2} aria-hidden />
        </button>
      </div>
      <p
        id="username-error"
        role={error ? 'alert' : undefined}
        className={`mt-2.5 min-h-[1.25em] px-1 text-[13px] ${error ? 'text-error' : 'text-transparent'}`}
      >
        {error ?? '—'}
      </p>
    </form>
  );
}
