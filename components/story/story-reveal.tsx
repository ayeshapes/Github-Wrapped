'use client';

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import Link from 'next/link';
import type { WrappedSnapshot } from '@/lib/wrapped/assemble-snapshot';
import { ProgressBar } from '@/components/story/progress-bar';
import { LevelSlide } from '@/components/story/slides/level-slide';
import { StreakSlide } from '@/components/story/slides/streak-slide';
import { LanguagesSlide } from '@/components/story/slides/languages-slide';
import { YourStackSlide } from '@/components/story/slides/your-stack-slide';
import { LanguageEvolutionSlide } from '@/components/story/slides/language-evolution-slide';
import { GrowthSlide } from '@/components/story/slides/growth-slide';
import { HeatmapSlide } from '@/components/story/slides/heatmap-slide';
import { MonthlySlide } from '@/components/story/slides/monthly-slide';
import { WeekdaySlide } from '@/components/story/slides/weekday-slide';
import { WeirdStatsSlide } from '@/components/story/slides/weird-stats-slide';
import { TopRepoSlide } from '@/components/story/slides/top-repo-slide';
import { TimelineSlide } from '@/components/story/slides/timeline-slide';
import { AchievementsSlide } from '@/components/story/slides/achievements-slide';
import { NewVsMaintainedSlide } from '@/components/story/slides/new-vs-maintained-slide';
import { SocialSlide } from '@/components/story/slides/social-slide';
import { PersonalitySlide } from '@/components/story/slides/personality-slide';

const SLIDE_DURATION_MS = 6000;
const SWIPE_THRESHOLD = 60;

export function StoryReveal({ snapshot }: { snapshot: WrappedSnapshot }) {
  const slides = useMemo(
    () =>
      [
        <LevelSlide key="level" snapshot={snapshot} />,
        <StreakSlide key="streak" snapshot={snapshot} />,
        <GrowthSlide key="growth" snapshot={snapshot} />,
        <LanguagesSlide key="languages" snapshot={snapshot} />,
        <YourStackSlide key="your-stack" snapshot={snapshot} />,
        <LanguageEvolutionSlide key="language-evolution" snapshot={snapshot} />,
        <HeatmapSlide key="heatmap" snapshot={snapshot} />,
        <MonthlySlide key="monthly" snapshot={snapshot} />,
        <WeekdaySlide key="weekday" snapshot={snapshot} />,
        <WeirdStatsSlide key="weird-stats" snapshot={snapshot} />,
        <TopRepoSlide key="top-repo" snapshot={snapshot} />,
        // Null-guarded and left out of the deck until their data is
        // actually populated — see the doc comments on
        // `snapshot.timeline` / `snapshot.achievements` / `snapshot.repoAge`.
        snapshot.timeline.length > 0 ? <TimelineSlide key="timeline" snapshot={snapshot} /> : null,
        snapshot.achievements.length > 0 ? (
          <AchievementsSlide key="achievements" snapshot={snapshot} />
        ) : null,
        snapshot.repoAge ? <NewVsMaintainedSlide key="new-vs-maintained" snapshot={snapshot} /> : null,
        <SocialSlide key="social" snapshot={snapshot} />,
        <PersonalitySlide key="personality" snapshot={snapshot} />,
      ].filter((slide): slide is ReactElement => slide !== null),
    [snapshot],
  );

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const isLast = index === slides.length - 1;
  const prefersReducedMotion = useReducedMotion();

  function go(next: number) {
    if (next < 0 || next >= slides.length) return;
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  }

  // Auto-advance, paused on the final slide (which has its own CTA) and
  // while the person is actively pressing/dragging, and skipped entirely
  // for prefers-reduced-motion.
  useEffect(() => {
    if (paused || isLast || prefersReducedMotion) return;
    const timer = setTimeout(() => go(index + 1), SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, paused, isLast, prefersReducedMotion]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') go(index + 1);
      if (event.key === 'ArrowLeft') go(index - 1);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -SWIPE_THRESHOLD) go(index + 1);
    else if (info.offset.x > SWIPE_THRESHOLD) go(index - 1);
    setPaused(false);
  }

  return (
    <div
      className="dark relative flex h-dvh w-full flex-col overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #17181c 0%, #101114 100%)' }}
    >
      <div className="relative z-20 px-4 pt-4 sm:px-6 sm:pt-6">
        <ProgressBar
          count={slides.length}
          index={index}
          durationMs={SLIDE_DURATION_MS}
          paused={paused || isLast || prefersReducedMotion}
        />
        <div className="mt-4 flex items-center justify-between">
          <span className="font-mono text-[12px] text-white/50">@{snapshot.username}</span>
          <Link
            href="/"
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:text-white"
          >
            <X size={18} strokeWidth={1.75} />
          </Link>
        </div>
      </div>

      <div
        className="relative flex-1 touch-pan-y"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
      >
        {/* Invisible tap zones for prev/next, sized to leave a center
            zone free so pressing to pause doesn't also navigate. */}
        <button
          type="button"
          aria-label="Previous slide"
          className="absolute inset-y-0 left-0 z-10 w-[28%]"
          onClick={() => go(index - 1)}
        />
        <button
          type="button"
          aria-label="Next slide"
          className="absolute inset-y-0 right-0 z-10 w-[28%]"
          onClick={() => go(index + 1)}
        />

        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={index}
            custom={direction}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.15}
            onDragEnd={handleDragEnd}
            initial={{ opacity: 0, x: prefersReducedMotion ? 0 : direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: prefersReducedMotion ? 0 : direction * -24 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.28, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            {slides[index]}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function useReducedMotion() {
  const ref = useRef(false);
  const [value, setValue] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    ref.current = mql.matches;
    setValue(mql.matches);
    const handler = () => setValue(mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return value;
}
