import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/theme-toggle';

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between px-6 py-5 sm:px-10">
      <Logo />
      <ThemeToggle />
    </header>
  );
}
