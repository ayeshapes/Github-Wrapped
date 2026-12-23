import type { ReactNode } from 'react';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import styles from './report-state.module.css';

export function ReportState({
  phase,
  children,
}: {
  phase: 'loading' | 'error';
  children: ReactNode;
}) {
  return (
    <main className={styles.page} data-phase={phase}>
      <header className={styles.masthead}>
        <Logo className="min-h-11" />
        <div className={styles.headerMeta}>
          <span className={styles.edition}>{new Date().getUTCFullYear()}</span>
          <ThemeToggle />
        </div>
      </header>
      <section className={styles.body} aria-labelledby="replay-state-title">
        <div className={styles.signal} aria-hidden="true">
          <i />
        </div>
        {children}
      </section>
    </main>
  );
}
