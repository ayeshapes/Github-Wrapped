import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ReportState } from './report-state';
import styles from './report-state.module.css';

export function LoadingState({ username }: { username: string }) {
  return (
    <ReportState phase="loading">
      <h1 id="replay-state-title" className={styles.title}>
        Reading your activity.
      </h1>
      <p className={styles.description} role="status" aria-atomic="true">
        Gathering public GitHub activity for <strong>@{username}</strong>.
      </p>
      <div className={styles.actions}>
        <Link href="/" className={styles.secondary}>
          <ArrowLeft size={17} aria-hidden="true" /> Back to start
        </Link>
      </div>
    </ReportState>
  );
}
