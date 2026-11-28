import GrowingNetwork from "@/components/GrowingNetwork";
import Timeline from "@/components/Timeline";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main>
      <section className={styles.hero}>
        <h1 className={styles.title}>Hálózatok</h1>
        <p className={styles.subtitle}>Diploma munka prototípus</p>
      </section>

      <section className={styles.network} aria-hidden="true">
        <GrowingNetwork className={styles.networkCanvas} />
      </section>

      <Timeline className={styles.timeline} curveClassName={styles.curve} />
    </main>
  );
}
