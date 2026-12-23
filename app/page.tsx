import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { LandingShowcase } from '@/components/landing/landing-showcase';
import { ReplayPrism } from '@/components/landing/replay-prism';
import { UsernameForm } from '@/components/landing/username-form';
import { SiteHeader } from '@/components/site-header';
import styles from '@/components/landing/replay-cover.module.css';

export const revalidate = 86400;

export default function Home() {
  const year = new Date().getUTCFullYear();

  return (
    <div className={styles.page}>
      <div className={styles.heroBand}>
        <div className={styles.masthead}>
          <SiteHeader />
        </div>

        <main className={styles.frame} aria-labelledby="replay-title">
          <div className={styles.intro}>
            <p className={styles.edition}>{year} edition</p>
            <h1 id="replay-title" className={styles.headline}>
              <span className={styles.line}>
                <span>Replay your</span>
              </span>{' '}
              <span className={styles.line}>
                <span>year on</span>
              </span>{' '}
              <span className={styles.line}>
                <span>
                  GitHub<span className={styles.period}>.</span>
                </span>
              </span>
            </h1>
            <p className={styles.deck}>
              Public commits, streaks, and stack — turned into a shareable card. No sign-in.
            </p>
            <div className={styles.action}>
              <UsernameForm />
            </div>
          </div>

          <div className={styles.stage}>
            <ReplayPrism />
          </div>
        </main>

        <div className={styles.heroFoot}>
          <a href="#preview" className={styles.scrollHint}>
            Inside your recap <ArrowDown size={13} aria-hidden="true" />
          </a>
          <a
            href="https://github.com/ayeshapes/Github-Wrapped"
            aria-label="View project source"
            className={styles.sourceLink}
          >
            Source <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </div>

      <LandingShowcase year={year} />
    </div>
  );
}
