import type { ReactNode } from 'react';
import s from './annual-report.module.css';

export function SlideShell({
  eyebrow,
  children,
  footer,
}: {
  eyebrow: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <article className={s.sheet}>
      <h1 className={s.sectionName}>
        <span className={s.sectionDot} aria-hidden="true" />
        {eyebrow}
      </h1>
      <div className={s.body}>{children}</div>
      {footer && <div className={s.endnote}>{footer}</div>}
    </article>
  );
}

export function BigStat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className={s.statBlock}>
      <span className={s.bigStat}>{value}</span>
      <span className={s.caption}>{label}</span>
    </div>
  );
}

export function EmptyChapterNote({
  label,
  title,
  detail,
}: {
  label?: string;
  title: string;
  detail?: string;
}) {
  return (
    <div className={s.emptyCard}>
      {label && <span className={s.emptyEyebrow}>{label}</span>}
      <h2 className={s.emptyTitle}>{title}</h2>
      {detail && <p className={s.emptyDetail}>{detail}</p>}
    </div>
  );
}
