import Timeline from "@/components/Timeline";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main>
      <section className={styles.hero}>
        <h1 className={styles.title}>Hálózatok</h1>
        <p className={styles.subtitle}>Diploma munka prototípus</p>
      </section>

      <Timeline
        className={styles.timeline}
        curveClassName={styles.curve}
        networkClassName={styles.networkCanvas}
      />
    </main>
  );
}
