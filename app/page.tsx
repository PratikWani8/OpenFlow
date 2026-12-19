import Link from "next/link";
import TrackGrid from "@/components/tracks/TrackGrid";
import Spotlight from "./spotlight";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/jetbrains-mono";
import styles from "./home.module.css";

export default function Home() {
  return (
    <main className={styles.home}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <Spotlight />
        <div className={`wrap ${styles.content}`}>
          <h1 id="hero-title"><span>Get ready for</span>{" "}<span>placements.</span></h1>
          <p className={styles.sub}>Practise coding, aptitude and CS fundamentals with worked solutions. Start without an account.</p>
          <div className={styles.actions}>
            <Link href="/dashboard">
              Start practising
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <Link href="/mock">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="7" /><path d="M12 14V10M9.5 3h5M12 3v4" /></svg>
              8-minute mock
            </Link>
          </div>
          <p className={styles.legend}>
            <strong>Problems on the surface. Worked solutions underneath.</strong>
            <span className={styles.dsa}>DSA</span>
            <span className={styles.apt}>Aptitude</span>
            <span className={styles.cs}>CS fundamentals</span>
          </p>
        </div>
      </section>
      <div className="wrap">
        <TrackGrid />
        <section className={styles.preparation} aria-labelledby="preparation-heading">
          <h2 id="preparation-heading">Plan your placement preparation</h2>
          <p>Start from your current level, then practise and review consistently.</p>
          <div className={styles.preparationGrid}>
            <Link href="/readiness" prefetch={false} className={styles.preparationLink}>
              <div>
                <h3>Find your starting point</h3>
                <p>Take the 35-minute readiness assessment and build a plan from your weaker topics.</p>
              </div>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <Link href="/roadmap" prefetch={false} className={styles.preparationLink}>
              <div>
                <h3>Continue your study plan</h3>
                <p>Open your saved 7-, 15- or 30-day roadmap and resume the next session.</p>
              </div>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <Link href="/study" prefetch={false} className={styles.preparationLink}>
              <div>
                <h3>Practise and review</h3>
                <p>Use daily missions, learning insights and your review queue to strengthen weak topics.</p>
              </div>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
