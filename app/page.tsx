import { ConversationArt, ForestArt, InternetArt, ScentArt } from "@/components/Artwork";
import HorizontalScroll from "@/components/HorizontalScroll";
import styles from "./page.module.css";

// 1px a 1920 széles terven, a tervlap szélességéhez mérve (container query egység)
const cq = (px: number) => `${((px / 1920) * 100).toFixed(3)}cqw`;

// A szakaszok a vízszintes terv sorrendjében, a szövegek helyével (px a terven).
// A jegyzet sorai: [címke, érték]
const sections = [
  {
    title: "Internet",
    text: "Hálózatnak építették. Itt nincs mit eldöntenem a vonalak fizikailag léteznek.",
    titleAt: [22, 102],
    textAt: [24, 217, 608],
    noteAt: [1445, 978, 420],
    note: [
      ["csomópont", "adatközpontok, útválasztók"],
      ["kapcsola", "optikai kábel"],
      ["vágás", "egy kontinensnél"],
    ],
    Art: InternetArt,
  },
  {
    title: "Egy beszélgetés",
    text: "Megrajzolható. De a szünetek, a hangsúly és az, amit nem mondtunk ki, kimarad belőle.",
    titleAt: [19, 100],
    textAt: [25, 231, 764],
    noteAt: [1446, 978, 420],
    note: [
      ["csomópont", "megszólalások"],
      ["kapcsola", "mire válaszol"],
      ["vágás", "ahol elhallgattunk"],
    ],
    Art: ConversationArt,
  },
  {
    title: "Erdő",
    text: "Elfogadjuk hálózatnak. Pedig már itt is én mondom meg, hol ér véget egy gombatelep.",
    titleAt: [20, 99],
    textAt: [23, 213, 762],
    noteAt: [1446, 954, 452],
    note: [
      ["csomópont", "fák és gombatelepek"],
      ["kapcsola", "tápanyagcsere"],
      ["vágás", "az erdő szélén de a háló nem ér ott véget"],
    ],
    Art: ForestArt,
  },
  {
    title: "Egy illat",
    text: "Elfogadjuk hálózatnak. Pedig már itt is én mondom meg, hol ér véget egy gombatelep.",
    titleAt: [20, 101],
    textAt: [24, 226, 767],
    noteAt: [1446, 978, 420],
    note: [
      ["csomópont", "— nincs"],
      ["kapcsola", "— nincs"],
      ["vágás", "nem tudom hol"],
    ],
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

      <HorizontalScroll labels={sections.map((sec) => sec.title)}>
        {sections.map(({ title, text, titleAt, textAt, noteAt, note, Art }) => (
          <section key={title} className={styles.panel}>
            <div className={styles.board}>
              <Art />
              <h2 className={styles.sectionTitle} style={{ left: cq(titleAt[0]), top: cq(titleAt[1]) }}>
                {title}
              </h2>
              <p
                className={styles.sectionText}
                style={{ left: cq(textAt[0]), top: cq(textAt[1]), width: cq(textAt[2]) }}
              >
                {text}
              </p>
              <dl className={styles.note} style={{ left: cq(noteAt[0]), top: cq(noteAt[1]), width: cq(noteAt[2]) }}>
                {note.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}:</dt> <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        ))}
      </HorizontalScroll>
    </main>
  );
}
