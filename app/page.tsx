import { ConversationArt, ForestArt, InternetArt, ScentArt } from "@/components/Artwork";
import styles from "./page.module.css";

const vw = (px: number) => `${((px / 1920) * 100).toFixed(3)}vw`;

const NOTE_LEFT = "csomópont\nkapcsolatoptikai\nvágásegy";
const NOTE_RIGHT = "adatközpontok, útválasztók\noptikai kábel\nkontinensnél";

// A szakaszok szövegeinek helye a terv szerint (a szakasz bal felső sarkától)
const sections = [
  { title: "Internet", x: 23, y: 853, Art: InternetArt },
  { title: "Egy beszélgetés", x: 27, y: 881, Art: ConversationArt },
  { title: "Erdő", x: 20, y: 881, Art: ForestArt },
  { title: "Egy illat", x: 27, y: 881, Art: ScentArt },
];

export default function Home() {
  return (
    <main>
      <section className={styles.hero}>
        <h1 className={styles.title}>Hálózatok</h1>
        <p className={styles.subtitle}>Diploma munka prototípus</p>
        <p className={styles.lead}>
          A hálózat nem magától van ott. Valaki eldönti, mi számít csomó pontnak és mi
          kapcsolódik össze. Ez döntés, és általában láthatatlan marad.
        </p>
      </section>

      {sections.map(({ title, x, y, Art }) => (
        <section key={title} className={styles.section}>
          <Art />
          <h2 className={styles.sectionTitle} style={{ left: vw(x), top: vw(y) }}>
            {title}
          </h2>
          <p className={styles.note} style={{ left: vw(x), top: vw(y + 121) }}>
            {NOTE_LEFT}
          </p>
          <p className={styles.note} style={{ left: `max(${vw(x + 286)}, calc(${vw(x)} + 8.5rem))`, top: vw(y + 121) }}>
            {NOTE_RIGHT}
          </p>
        </section>
      ))}
    </main>
  );
}
