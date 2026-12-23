import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/theme-toggle';

export function SiteHeader() {
  return (
    <header className="mx-auto flex min-h-[4.25rem] w-full max-w-[var(--replay-frame,82rem)] items-center justify-between gap-3 border-b border-[var(--line)]">
      <Logo className="min-h-11" />
      <ThemeToggle />
    </header>
  );
}
