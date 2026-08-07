import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SlideShell } from '@/components/story/slide-shell';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';

export function PersonalitySlide({ snapshot }: { snapshot: WrappedSnapshot }) {
  return (
    <SlideShell
      eyebrow="Your personality"
      footer={
        <Link
          href={`/u/${encodeURIComponent(snapshot.username)}`}
          className="flex w-full items-center justify-center gap-1.5 rounded-[10px] bg-brand px-5 py-3 text-[14px] font-medium text-brand-ink transition-transform hover:brightness-110 active:scale-[0.98]"
        >
          Get your share card
          <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
        </Link>
      }
    >
      <p className="text-balance font-display text-[24px] font-medium leading-snug text-white sm:text-[28px]">
        &ldquo;{snapshot.personality}&rdquo;
      </p>
    </SlideShell>
  );
}
