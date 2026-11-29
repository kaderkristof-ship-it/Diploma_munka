import { ConversationArt, ForestArt, InternetArt, ScentArt } from "@/components/Artwork";
import HorizontalScroll from "@/components/HorizontalScroll";
import styles from "./page.module.css";

// 1px a 1920 széles terven, a tervlap szélességéhez mérve (container query egység)
const cq = (px: number) => `${((px / 1920) * 100).toFixed(3)}cqw`;

const NOTE_LEFT = "csomópont\nkapcsolatoptikai\nvágásegy";
const NOTE_RIGHT = "adatközpontok, útválasztók\noptikai kábel\nkontinensnél";

// A szakaszok a vízszintes terv sorrendjében, a szövegek helyével (px a terven)
const sections = [
  {
    title: "Internet",
    text: "Hálózatnak építették. Itt nincs mit eldöntenem a vonalak fizikailag léteznek.",
    titleAt: [22, 102],
    textAt: [24, 217],
    notesY: 935,
    Art: InternetArt,
  },
  {
    title: "Erdő",
    text: "Elfogadjuk hálózatnak. Pedig már itt is én mondom meg, hol ér véget egy gombatelep.",
    titleAt: [20, 99],
    textAt: [23, 213],
    notesY: 950,
    Art: ForestArt,
  },
  {
    title: "Egy beszélgetés",
    text: "Megrajzolható. De a szünetek, a hangsúly és az, amit nem mondtunk ki, kimarad belőle.",
    titleAt: [19, 100],
    textAt: [25, 231],
    notesY: 1002,
    Art: ConversationArt,
  },
  {
    title: "Egy illat",
    text: "Elfogadjuk hálózatnak. Pedig már itt is én mondom meg, hol ér véget egy gombatelep.",
    titleAt: [20, 101],
    textAt: [24, 226],
    notesY: 960,
    Art: ScentArt,
  },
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

      <HorizontalScroll count={sections.length}>
        {sections.map(({ title, text, titleAt, textAt, notesY, Art }) => (
          <section key={title} className={styles.panel}>
            <div className={styles.board}>
              <Art />
              <h2 className={styles.sectionTitle} style={{ left: cq(titleAt[0]), top: cq(titleAt[1]) }}>
                {title}
              </h2>
              <p className={styles.sectionText} style={{ left: cq(textAt[0]), top: cq(textAt[1]) }}>
                {text}
              </p>
              <p className={styles.note} style={{ left: cq(1132), top: cq(notesY) }}>
                {NOTE_LEFT}
              </p>
              <p className={styles.note} style={{ left: cq(1446), top: cq(notesY) }}>
                {NOTE_RIGHT}
              </p>
            </div>
          </section>
        ))}
      </HorizontalScroll>
    </main>
  );
}
