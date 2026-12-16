"use client";

import { useEffect, useRef } from "react";
import { GREEN } from "@/lib/artwork";
import styles from "./Artwork.module.css";

/**
 * Internet: lebegő (fehér) csomópontok. Amikor odagörgetsz, a zöld kapcsolatok
 * egymás után kinőnek a csomópontok között, és utána megmaradnak, miközben a
 * négyzetek folyamatosan mozognak (a kapcsolatok követik őket).
 */

const SIZE = 15.24; // négyzet mérete a terven
const HALF_WIDTH = 3.6; // a kapcsolat vastag végének fél szélessége

// A terv 9 csomópontja (középpontok, 1920×1080-as koordináták)
const HUBS: [number, number][] = [
  [691.2, 282.4], // 0
  [1196, 742.8], // 1
  [1349.9, 592.1], // 2
  [1021.2, 370.6], // 3
  [796.6, 797.6], // 4
  [650.7, 607.4], // 5
  [489.3, 660], // 6
  [985.2, 599.7], // 7
  [1314.3, 342.3], // 8
];

// Kapcsolatok a terv szerint: [vastag vég, hegyes vég], kinövési sorrendben
const LINKS: [number, number][] = [
  [5, 0],
  [5, 6],
  [5, 4],
  [5, 3],
  [0, 6],
  [0, 3],
  [6, 4],
  [7, 5],
  [4, 7],
  [3, 2],
  [1, 3],
  [8, 7],
  [7, 1],
  [2, 7],
  [2, 8],
  [2, 1],
];

// Extra csomópontok, hogy sűrűbb legyen a háló (a legközelebbiekhez kapcsolódnak)
const FLOATERS: [number, number][] = [
  [560, 420],
  [880, 250],
  [1150, 260],
  [1460, 470],
  [1240, 520],
  [880, 470],
  [600, 790],
  [1050, 820],
  [1420, 760],
  [420, 520],
];

// Minden extra csomópont a két legközelebbi csomóponthoz kapcsolódik
const ALL: [number, number][] = [...HUBS, ...FLOATERS];
const EXTRA_LINKS: [number, number][] = (() => {
  const seen = new Set(LINKS.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
  const out: [number, number][] = [];
  FLOATERS.forEach((_, fi) => {
    const i = HUBS.length + fi;
    const [x, y] = ALL[i];
    const nearest = ALL.map((p, j) => ({ j, d: Math.hypot(p[0] - x, p[1] - y) }))
      .filter((n) => n.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const { j } of nearest) {
      const k = `${Math.min(i, j)}-${Math.max(i, j)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push([j, i]); // a meglévő csomópontból nő ki az új felé
    }
  });
  return out;
})();
const ALL_LINKS = [...LINKS, ...EXTRA_LINKS];

const GROW_MS = 700; // egy kapcsolat kinövése
const STAGGER_MS = 110; // ennyivel később indul a következő

type Mover = { bx: number; by: number; ax: number; ay: number; fx: number; fy: number; px: number; py: number };

function makeMover([bx, by]: [number, number], amp: number): Mover {
  const r = Math.random;
  return {
    bx,
    by,
    ax: amp * (0.6 + 0.4 * r()),
    ay: amp * (0.6 + 0.4 * r()),
    fx: 0.0005 + 0.0006 * r(),
    fy: 0.0005 + 0.0006 * r(),
    px: r() * Math.PI * 2,
    py: r() * Math.PI * 2,
  };
}

function pos(m: Mover, t: number): [number, number] {
  return [m.bx + m.ax * Math.sin(t * m.fx + m.px), m.by + m.ay * Math.sin(t * m.fy + m.py)];
}

const ease = (p: number) => 1 - Math.pow(1 - p, 3);

export default function InternetArt() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const linkEls = Array.from(svg.querySelectorAll<SVGPathElement>("[data-link]"));
    const nodeEls = Array.from(svg.querySelectorAll<SVGRectElement>("[data-node]"));

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const movers = [
      ...HUBS.map((p) => makeMover(p, reduceMotion ? 0 : 40)),
      ...FLOATERS.map((p) => makeMover(p, reduceMotion ? 0 : 44)),
    ];

    let growStart = -1; // mikor kezdtek kinőni a kapcsolatok (-1 = még nem)
    let visible = false;
    let raf = 0;

    const draw = (t: number) => {
      const pts = movers.map((m) => pos(m, t));
      pts.forEach(([x, y], i) => {
        nodeEls[i].setAttribute("x", (x - SIZE / 2).toFixed(1));
        nodeEls[i].setAttribute("y", (y - SIZE / 2).toFixed(1));
      });
      ALL_LINKS.forEach(([a, b], i) => {
        let p = 0;
        if (growStart >= 0) {
          p = reduceMotion ? 1 : Math.min(1, Math.max(0, (t - growStart - i * STAGGER_MS) / GROW_MS));
        }
        if (p <= 0) {
          linkEls[i].setAttribute("d", "");
          return;
        }
        const [ax, ay] = pts[a];
        const [bx, by] = pts[b];
        const e = ease(p);
        const tx = ax + (bx - ax) * e;
        const ty = ay + (by - ay) * e;
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = (-(by - ay) / len) * HALF_WIDTH;
        const ny = ((bx - ax) / len) * HALF_WIDTH;
        linkEls[i].setAttribute(
          "d",
          `M${(ax + nx).toFixed(1)} ${(ay + ny).toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}L${(ax - nx).toFixed(1)} ${(ay - ny).toFixed(1)}Z`,
        );
      });
    };

    const tick = (t: number) => {
      raf = 0;
      draw(t);
      if (visible && !reduceMotion) raf = requestAnimationFrame(tick);
    };

    draw(performance.now());

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
        if (visible && growStart < 0) growStart = performance.now();
        if (visible && !raf) raf = requestAnimationFrame(tick);
        if (reduceMotion && visible) draw(performance.now());
      },
      { threshold: [0, 0.35] },
    );
    io.observe(svg);

    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <svg ref={svgRef} className={styles.stage} viewBox="0 0 1920 1080" fill="none" aria-hidden="true">
      <g fill={GREEN}>
        {ALL_LINKS.map((_, i) => (
          <path key={i} data-link="" />
        ))}
      </g>
      <g fill="var(--fg)">
        {ALL.map(([x, y], i) => (
          <rect key={i} data-node="" x={x - SIZE / 2} y={y - SIZE / 2} width={SIZE} height={SIZE} />
        ))}
      </g>
    </svg>
  );
}
