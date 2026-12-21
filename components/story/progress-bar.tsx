import s from './annual-report.module.css';

export function ProgressBar({ count, index }: { count: number; index: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Chapter progress"
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-valuetext={`Chapter ${index + 1} of ${count}`}
      className={s.progress}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          data-state={i < index ? 'read' : i === index ? 'current' : 'unread'}
        />
      ))}
    </div>
  );
}
