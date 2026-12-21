'use client';

import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, X } from 'lucide-react';
import Link from 'next/link';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { ReplayCardButton } from '@/components/share/replay-card-button';
import { ThemeToggle } from '@/components/theme-toggle';
import { Logo } from '@/components/ui/logo';
import { ProgressBar } from './progress-bar';
import { LevelSlide } from './slides/level-slide';
import { StreakSlide } from './slides/streak-slide';
import { LanguagesSlide } from './slides/languages-slide';
import { YourStackSlide } from './slides/your-stack-slide';
import { LanguageEvolutionSlide } from './slides/language-evolution-slide';
import { GrowthSlide } from './slides/growth-slide';
import { HeatmapSlide } from './slides/heatmap-slide';
import { MonthlySlide } from './slides/monthly-slide';
import { WeekdaySlide } from './slides/weekday-slide';
import { WeirdStatsSlide } from './slides/weird-stats-slide';
import { TopRepoSlide } from './slides/top-repo-slide';
import { TimelineSlide } from './slides/timeline-slide';
import { AchievementsSlide } from './slides/achievements-slide';
import { NewVsMaintainedSlide } from './slides/new-vs-maintained-slide';
import { SocialSlide } from './slides/social-slide';
import { PersonalitySlide } from './slides/personality-slide';
import s from './annual-report.module.css';

type Direction = 'initial' | 'next' | 'back';
const folio = (n: number) => String(n).padStart(2, '0');

export function StoryReveal({ snapshot }: { snapshot: WrappedSnapshot }) {
  const chapters: [string, ComponentType<{ snapshot: WrappedSnapshot }>][] = [
    ['Year in activity', LevelSlide],
    ['Streak', StreakSlide],
    ['Growth', GrowthSlide],
    ['Languages', LanguagesSlide],
    ['Your stack', YourStackSlide],
    ['Language evolution', LanguageEvolutionSlide],
    ['Contributions', HeatmapSlide],
    ['Month by month', MonthlySlide],
    ['Weekday rhythm', WeekdaySlide],
    ['Odds and ends', WeirdStatsSlide],
    ['Top repository', TopRepoSlide],
  ];
  if (snapshot.timeline.length) chapters.push(['Timeline', TimelineSlide]);
  if (snapshot.achievements.length) chapters.push(['Achievements', AchievementsSlide]);
  if (snapshot.repoAge) chapters.push(['New and maintained', NewVsMaintainedSlide]);
  chapters.push(['Community', SocialSlide], ['Personality', PersonalitySlide]);

  const count = chapters.length;
  const [{ index, direction, previousIndex }, setCursor] = useState<{
    index: number;
    direction: Direction;
    previousIndex: number | null;
  }>({
    index: 0,
    direction: 'initial',
    previousIndex: null,
  });
  const [title, Chapter] = chapters[index];
  const PreviousChapter = previousIndex === null ? null : chapters[previousIndex][1];
  const isLast = index === count - 1;
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const report = useRef<HTMLElement>(null);
  const outgoing = useRef<HTMLDivElement>(null);
  const primarySlot = useRef<HTMLDivElement>(null);
  const transferPrimaryFocus = useRef(false);

  const go = useCallback(
    (delta: number) => {
      transferPrimaryFocus.current = Boolean(
        document.activeElement && primarySlot.current?.contains(document.activeElement),
      );
      const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setCursor((current) => {
        const next = Math.max(0, Math.min(count - 1, current.index + delta));
        return next === current.index
          ? current
          : {
              index: next,
              direction: next > current.index ? 'next' : 'back',
              previousIndex: animate ? current.index : null,
            };
      });
    },
    [count],
  );
  useEffect(() => {
    if (
      direction !== 'initial' &&
      report.current &&
      report.current.getBoundingClientRect().top < -1
    )
      report.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (transferPrimaryFocus.current && document.activeElement === document.body)
      primarySlot.current?.querySelector('button')?.focus({ preventScroll: true });
    transferPrimaryFocus.current = false;
  }, [index, direction]);
  useEffect(() => {
    const node = outgoing.current;
    if (!node) return;
    const clear = (event: Event) => {
      if (event.target !== node) return;
      setCursor((current) =>
        current.index === index && current.previousIndex === previousIndex
          ? { ...current, previousIndex: null }
          : current,
      );
    };
    node.addEventListener('animationend', clear);
    node.addEventListener('animationcancel', clear);
    return () => {
      node.removeEventListener('animationend', clear);
      node.removeEventListener('animationcancel', clear);
    };
  }, [index, previousIndex]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (
        e.target instanceof Element &&
        e.target.closest('input,select,textarea,[contenteditable="true"]')
      )
        return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        go(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [go]);

  return (
    <main
      className={s.report}
      ref={report}
      aria-label={`${snapshot.year} GitHub Replay for ${snapshot.username}`}
    >
      <header className={s.header}>
        <Logo className="min-h-11" />
        <div className={s.headerActions}>
          <ThemeToggle />
          <Link href="/" className={s.close} aria-label="Close recap">
            <X size={17} aria-hidden />
            <span>Close</span>
          </Link>
        </div>
      </header>
      <div className={s.chapters}>
        <span className={s.user}>
          @{snapshot.username} <span className={s.separator}>/</span> {snapshot.year}
        </span>
        <ProgressBar count={count} index={index} />
      </div>
      <div
        className={s.viewport}
        onTouchStart={(e) => {
          swipe.current =
            e.touches.length === 1 &&
            e.target instanceof Element &&
            !e.target.closest('a,button,input,select,textarea,[contenteditable="true"]')
              ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
              : null;
        }}
        onTouchCancel={() => {
          swipe.current = null;
        }}
        onTouchEnd={(e) => {
          const start = swipe.current;
          swipe.current = null;
          if (!start || !e.changedTouches[0]) return;
          const dx = e.changedTouches[0].clientX - start.x,
            dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
        }}
      >
        {PreviousChapter && (
          <div
            key={`exit-${previousIndex}-${index}`}
            className={s.outgoing}
            data-motion={direction}
            aria-hidden="true"
            inert
            ref={outgoing}
          >
            <PreviousChapter snapshot={snapshot} />
          </div>
        )}
        <section
          key={index}
          className={s.chapter}
          data-motion={direction}
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${count}: ${title}`}
        >
          <Chapter snapshot={snapshot} />
        </section>
      </div>
      <footer className={s.controls}>
        <div className={s.folio} aria-live="polite" aria-atomic="true">
          <strong>{folio(index + 1)}</strong>
          <span>/ {folio(count)}</span>
          <span className={s.chapterName} aria-hidden="true">
            {title}
          </span>
          <span className="sr-only">{title}</span>
        </div>
        <div className={s.actions}>
          {isLast && (
            <button
              type="button"
              className={s.restart}
              onClick={() => go(-count)}
              aria-label="Read again"
            >
              <RotateCcw size={15} aria-hidden />
              <span>Read again</span>
            </button>
          )}
          <button
            type="button"
            className={s.secondary}
            aria-label="Previous slide"
            disabled={index === 0}
            onClick={() => go(-1)}
          >
            <ArrowLeft size={16} aria-hidden />
            Back
          </button>
          <div className={s.primarySlot} ref={primarySlot}>
            {!isLast ? (
              <button
                type="button"
                className={s.primary}
                aria-label="Next slide"
                onClick={() => go(1)}
              >
                Next
                <ArrowRight size={17} aria-hidden />
              </button>
            ) : (
              <ReplayCardButton snapshot={snapshot} className={s.primary} />
            )}
          </div>
        </div>
      </footer>
    </main>
  );
}
