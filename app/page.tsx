import styles from "./page.module.css";

export default function Home() {
  return (
    <main>
      <section className={styles.hero}>
        <h1 className={styles.title}>Hálózatok</h1>
        <p className={styles.subtitle}>Diploma munka prototípus</p>
      </section>

      <section className={styles.timeline} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.curve} src="/curve.svg" alt="" width={219} height={2027} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.dot} src="/ellipse.svg" alt="" width={34} height={34} />
      </section>
    </main>
  );
}
