'use client';

import { useEffect, useRef } from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import styles from './landing-showcase.module.css';

const PREVIEW_HEATMAP = [
  0, 1, 2, 0, 1, 3, 2, 1, 0, 0, 2, 4, 3, 2, 1, 0, 1, 2, 3, 4, 4, 2, 1, 0, 2, 3,
  1, 2, 3, 1, 0, 2, 3, 2, 1, 2, 4, 3, 1, 2, 3, 2, 4, 4, 3, 1, 2, 0, 1, 3, 4, 2,
  0, 0, 1, 2, 3, 4, 3, 0, 1, 2, 3, 3, 2, 1, 0, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 1,
  1, 2, 0, 1, 2, 3, 2, 2, 1, 0, 1, 2, 4, 3, 2, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3,
];

const PREVIEW_MONTHS = [
  { label: 'J', h: 36 },
  { label: 'F', h: 18 },
  { label: 'M', h: 48 },
  { label: 'A', h: 28 },
  { label: 'M', h: 14 },
  { label: 'J', h: 56 },
  { label: 'J', h: 74 },
  { label: 'A', h: 100, peak: true },
  { label: 'S', h: 62 },
  { label: 'O', h: 44 },
  { label: 'N', h: 68 },
  { label: 'D', h: 52 },
];

export function LandingShowcase({ year }: { year: number }) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = root.querySelectorAll<HTMLElement>('[data-reveal]');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = 'true';
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.16 },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  function focusHeroInput() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      document.querySelector<HTMLInputElement>('main input[name="username"]')?.focus();
    }, 380);
  }

  return (
    <>
      <section
        id="preview"
        ref={sectionRef}
        className={styles.flipSection}
        aria-labelledby="showcase-title"
      >
        <div className={styles.inner}>
          <div className={styles.regRow} aria-hidden="true">
            <span>+</span>
            <span>02 // INSIDE YOUR RECAP</span>
            <span>+</span>
          </div>

          <div className={styles.headerGrid} data-reveal="">
            <h2 id="showcase-title" className={styles.sectionTitle}>
              Sixteen chapters.
              <br />
              <span>One shareable artifact.</span>
            </h2>
            <p className={styles.sectionDeck}>
              Every public profile unlocks a guided story of your commits, streaks, languages,
              monthly rhythm, and a high-res PNG card ready to post.
            </p>
          </div>

          <div className={styles.spread}>
            {/* Card 01: Heatmap Plate */}
            <article className={`${styles.card} ${styles.cardTall}`} data-reveal="">
              <header className={styles.cardHead}>
                <span>01 / Activity</span>
                <span className={styles.sampleTag}>Sample</span>
              </header>
              <div className={styles.bigReadout}>
                <strong>1,482</strong>
                <span>contributions</span>
              </div>
              <div className={styles.miniGrid} aria-hidden="true">
                {PREVIEW_HEATMAP.map((lvl, idx) => (
                  <i key={idx} data-lvl={lvl} />
                ))}
              </div>
              <p className={styles.cardNote}>
                Full 52-week contribution plate with score, active days, and longest streak.
              </p>
            </article>

            {/* Card 02: Rhythm & Peak */}
            <article className={`${styles.card} ${styles.cardOffset}`} data-reveal="">
              <header className={styles.cardHead}>
                <span>02 / Rhythm</span>
                <span className={styles.sampleTag}>Sample</span>
              </header>
              <div className={styles.barWrap} aria-hidden="true">
                {PREVIEW_MONTHS.map((m, i) => (
                  <div key={i} className={styles.barCol}>
                    <div className={styles.barTrack}>
                      <span
                        className={m.peak ? styles.barPeak : styles.barFill}
                        style={{ height: `${m.h}%` }}
                      />
                    </div>
                    <small className={m.peak ? styles.labelPeak : undefined}>{m.label}</small>
                  </div>
                ))}
              </div>
              <div className={styles.cardSplit}>
                <div>
                  <strong>Aug</strong>
                  <span>Busiest month</span>
                </div>
                <div>
                  <strong>Wed</strong>
                  <span>Peak weekday</span>
                </div>
              </div>
              <p className={styles.cardNote}>
                Spot your surge months, weekday tempo, and year-over-year growth.
              </p>
            </article>

            {/* Card 03: Exportable Share Card */}
            <article className={`${styles.card} ${styles.cardDark}`} data-reveal="">
              <header className={styles.cardHeadDark}>
                <span className={styles.pinkLabel}>
                  <i aria-hidden="true" /> Replay / {year}
                </span>
                <span className={styles.handleTag}>@you</span>
              </header>
              <div className={styles.shareStats}>
                <div>
                  <strong>42d</strong>
                  <span>Streak</span>
                </div>
                <div>
                  <strong>TS</strong>
                  <span>Top stack</span>
                </div>
              </div>
              <div className={styles.stackBars} aria-hidden="true">
                <div>
                  <span style={{ width: '72%' }} className={styles.stackPink} />
                </div>
                <div>
                  <span style={{ width: '41%' }} />
                </div>
                <div>
                  <span style={{ width: '24%' }} />
                </div>
              </div>
              <div className={styles.cardDarkFoot}>
                <span>1200×630 PNG · instant</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </div>
            </article>
          </div>

          <div className={styles.specStrip} data-reveal="">
            <div>
              <strong>0</strong>
              <span>OAuth permissions</span>
            </div>
            <div>
              <strong>52w</strong>
              <span>Public commit graph</span>
            </div>
            <div>
              <strong>16</strong>
              <span>Editorial chapters</span>
            </div>
            <div>
              <strong>PNG</strong>
              <span>Instant card export</span>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.floodSection} aria-labelledby="flood-title">
        <div className={styles.floodInner}>
          <div className={styles.floodMeta}>
            <span>03 // READY WHEN YOU ARE</span>
            <span>{year} EDITION</span>
          </div>
          <div className={styles.floodMain}>
            <h2 id="flood-title" className={styles.floodTitle}>
              Your code wrote
              <br />a story. Replay it.
            </h2>
            <button type="button" onClick={focusHeroInput} className={styles.floodCta}>
              Enter your username
              <ArrowUp size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
          <footer className={styles.floodFooter}>
            <p>Public GitHub profiles only. No sign-in required.</p>
            <a href="https://github.com/ayeshapes/Github-Wrapped">
              github.com/ayeshapes/Github-Wrapped
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </footer>
        </div>
      </section>
    </>
  );
}
