'use client';

import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
  const { setTheme } = useTheme();

  function toggle() {
    setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--bg-2)]/70 text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
      aria-label="Switch between light and dark themes"
      title="Switch theme"
    >
      <Moon className="dark:hidden" size={17} strokeWidth={1.85} aria-hidden />
      <Sun className="hidden dark:block" size={17} strokeWidth={1.85} aria-hidden />
    </button>
  );
}
