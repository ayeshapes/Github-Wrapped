import Link from 'next/link';

/**
 * The one place brand magenta is allowed to be loud: the wordmark
 * itself. Everywhere else in the product it's a small accent, per the
 * design system's "brand owns the interface, user owns the content."
 */
export function Logo({ href = '/', className = '' }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2 font-display text-[15px] font-medium tracking-tight text-text-primary ${className}`}
      aria-label="GitHub Wrapped — home"
    >
      <span
        aria-hidden
        className="inline-block h-2 w-2 rounded-full bg-brand transition-transform group-hover:scale-125"
      />
      GitHub<span className="text-brand">Wrapped</span>
    </Link>
  );
}
