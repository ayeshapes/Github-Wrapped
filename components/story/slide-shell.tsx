import type { ReactNode } from 'react';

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
    <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center select-none">
      <span className="mb-6 font-mono text-[12px] uppercase tracking-[0.16em] text-white/50">
        {eyebrow}
      </span>
      <div className="flex w-full max-w-sm flex-col items-center">{children}</div>
      {footer && <div className="mt-8 w-full max-w-sm">{footer}</div>}
    </div>
  );
}

export function BigStat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-display text-[64px] font-semibold leading-none tracking-tight text-white sm:text-[80px]">
        {value}
      </span>
      <span className="mt-3 text-[14px] text-white/60">{label}</span>
    </div>
  );
}
