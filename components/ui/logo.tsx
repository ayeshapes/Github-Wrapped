import Link from 'next/link';

export function Logo({ href = '/', className = '' }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight text-text-primary ${className}`}
      aria-label="GitHub Replay home"
    >
      <svg viewBox="0 0 26 14" width="22" height="12" className="text-brand" aria-hidden="true">
        <path d="M0 0v14l11-7zm13 0v14l11-7z" fill="currentColor" />
      </svg>
      GitHub Replay
    </Link>
  );
}
