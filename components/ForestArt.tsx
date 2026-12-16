"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Artwork.module.css";

/**
 * Erdő: véletlen helyeken (fehér) kiindulópontok, amelyekből érhálózat ágazik ki
 * ("space colonization" algoritmus). Az ágak a csomóponttól kifelé fehérből
 * világoszöldbe váltanak, és a szomszédos hálók össze is nőhetnek.
 * A növekedést a görgetés vezérli: mire a szakasz teljesen beúszik, kész a háló.
 */

// A hatás területe a 1920×1080-as szakaszon belül (nagyjából középen)
const AREA = { x: 520, y: 250, w: 900, h: 640 };
const ROOTS = 9;
const NODE_SIZE = 16; // kör átmérője a terven (közepes hálónál)

const SEGMENT = 4; // egy ágszakasz hossza (px)
const ATTRACT = 34; // ekkora távolságból húz egy vonzópont (px)
const KILL = 7; // ennyire megközelítve a vonzópont elfogy (px)
const AREA_PER_ATTRACTOR = 130; // px² / vonzópont, kisebb = sűrűbb háló
const MERGE = 18; // ennyire megközelítve két külön háló összenő (px)
const MAX_BRIDGES = 2; // legfeljebb ennyi összenövés két háló között

// Vastagság: az ág annál vastagabb, minél több ág nő ki belőle (befelé vastagszik)
const TIP_WIDTH = 0.45;
const WIDTH_GAIN = 0.4;
const MAX_WIDTH = 8;
const COLOR_LEVELS = 14;

type Net = {
  nx: Float32Array;
  ny: Float32Array;
  parent: Int32Array;
  depth: Int32Array;
  count: number;
  stepEnd: number[]; // stepEnd[s] = ágpontok száma az s. lépés végén
  bridges: { a: number; b: number; step: number }[];
  width: Float32Array; // a parent→i szakasz vastagsága
  gradDepth: number; // ennyi lépés alatt vált fehérből zöldre
};

type Root = [x: number, y: number, size: number];

/** Véletlen, egymástól kellően távoli kiindulópontok (0–1 koordináták) és a hálók mérete. */
function randomRoots(): Root[] {
  const pts: Root[] = [];
  for (let tries = 0; pts.length < ROOTS && tries < 2000; tries++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.4;
    // néhány nagy, több közepes és kicsi háló
    const size = 0.3 + Math.pow(Math.random(), 1.5) * 1.6;
    const p: Root = [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, size];
    const minD = tries < 1500 ? 0.17 : 0.1;
    if (pts.every(([x, y]) => Math.hypot(x - p[0], (y - p[1]) * (AREA.h / AREA.w)) > minD)) pts.push(p);
  }
  return pts;
}

/** A teljes háló előre kiszámolva; a görgetés csak azt dönti el, mennyi látszik belőle. */
function simulate(w: number, h: number, roots: Root[]): Net {
  // vonzópontok egy szabálytalan szélű, középen sűrűbb ellipszisben
  const ax: number[] = [];
  const ay: number[] = [];
  const target = Math.round((w * h) / AREA_PER_ATTRACTOR);
  const lobes = Array.from({ length: 5 }, () => ({ f: 2 + Math.floor(Math.random() * 4), p: Math.random() * 6.28, a: 0.05 + Math.random() * 0.07 }));
  for (let i = 0; i < target * 2 && ax.length < target; i++) {
    const x = Math.random();
    const y = Math.random();
    const dx = (x - 0.5) * 2;
    const dy = (y - 0.5) * 2;
    const ang = Math.atan2(dy, dx);
    const edge = 0.88 + lobes.reduce((s, l) => s + l.a * Math.sin(ang * l.f + l.p), 0);
    const r = Math.hypot(dx, dy) / edge;
    const keep = r < 0.55 ? 1 : 1 - (r - 0.55) / 0.45;
    if (Math.random() < keep) {
      ax.push(x * w);
      ay.push(y * h);
    }
  }
  // minden kiindulópont körül néhány vonzópont, hogy biztosan kinőjön belőle a háló
  roots.forEach(([rx, ry]) => {
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + Math.random() * 0.5;
      const d = 14 + Math.random() * 16;
      ax.push(Math.min(w - 1, Math.max(0, rx * w + Math.cos(ang) * d)));
      ay.push(Math.min(h - 1, Math.max(0, ry * h + Math.sin(ang) * d)));
    }
  });
  const A = ax.length;
  const alive = new Uint8Array(A).fill(1);
  let aliveCount = A;
  const closest = new Int32Array(A).fill(-1);
  const closestD = new Float32Array(A).fill(Infinity);
  const cols = Math.ceil(w / ATTRACT) + 1;
  const rows = Math.ceil(h / ATTRACT) + 1;
  const cellHead = new Int32Array(cols * rows).fill(-1);
  const cellNext = new Int32Array(A);
  for (let a = 0; a < A; a++) {
    const c = Math.floor(ay[a] / ATTRACT) * cols + Math.floor(ax[a] / ATTRACT);
    cellNext[a] = cellHead[c];
    cellHead[c] = a;
  }

  const max = A * 4 + 64;
  const net: Net = {
    nx: new Float32Array(max),
    ny: new Float32Array(max),
    parent: new Int32Array(max),
    depth: new Int32Array(max),
    count: 0,
    stepEnd: [],
    bridges: [],
    width: new Float32Array(max),
    gradDepth: Math.max(18, Math.min(w, h) * 0.22 / SEGMENT),
  };
  const tree = new Int32Array(max); // melyik kiindulóponthoz tartozik
  // minden háló csak a saját hatósugarán belül nő → változatos méretek
  const reach2 = roots.map(([, , size]) => (Math.min(w, h) * 0.3 * size) ** 2);
  // ágpontok rácsa az összenövés kereséséhez
  const nCell = MERGE * 2;
  const nCols = Math.ceil(w / nCell) + 1;
  const nRows = Math.ceil(h / nCell) + 1;
  const nHead = new Int32Array(nCols * nRows).fill(-1);
  const nNext = new Int32Array(max);
  const pairBridges = new Map<number, number>();
  const bridged = new Uint8Array(max);
  const MERGE_SQ = MERGE * MERGE;
  const ATTRACT_SQ = ATTRACT * ATTRACT;
  const KILL_SQ = KILL * KILL;
  let step = 0;

  const add = (x: number, y: number, parent: number, root: number) => {
    const i = net.count++;
    net.nx[i] = x;
    net.ny[i] = y;
    net.parent[i] = parent;
    net.depth[i] = parent < 0 ? 0 : net.depth[parent] + 1;
    tree[i] = root;
    const cx = Math.floor(x / ATTRACT);
    const cy = Math.floor(y / ATTRACT);
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      if (gy < 0 || gy >= rows) continue;
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        if (gx < 0 || gx >= cols) continue;
        for (let a = cellHead[gy * cols + gx]; a >= 0; a = cellNext[a]) {
          if (!alive[a]) continue;
          const dx = ax[a] - x;
          const dy = ay[a] - y;
          const d = dx * dx + dy * dy;
          if (d < KILL_SQ) {
            alive[a] = 0;
            aliveCount--;
          } else if (
            d < ATTRACT_SQ &&
            d < closestD[a] &&
            (ax[a] - roots[root][0] * w) ** 2 + (ay[a] - roots[root][1] * h) ** 2 < reach2[root]
          ) {
            closestD[a] = d;
            closest[a] = i;
          }
        }
      }
    }
    // összenövés: ha egy másik háló ága nagyon közel van, összekötjük őket
    const ncx = Math.floor(x / nCell);
    const ncy = Math.floor(y / nCell);
    if (parent >= 0) {
      search: for (let gy = ncy - 1; gy <= ncy + 1; gy++) {
        if (gy < 0 || gy >= nRows) continue;
        for (let gx = ncx - 1; gx <= ncx + 1; gx++) {
          if (gx < 0 || gx >= nCols) continue;
          for (let j = nHead[gy * nCols + gx]; j >= 0; j = nNext[j]) {
            if (tree[j] === root || bridged[j]) continue;
            const dx = net.nx[j] - x;
            const dy = net.ny[j] - y;
            if (dx * dx + dy * dy > MERGE_SQ) continue;
            const key = Math.min(root, tree[j]) * 64 + Math.max(root, tree[j]);
            const n = pairBridges.get(key) ?? 0;
            if (n >= MAX_BRIDGES) continue;
            pairBridges.set(key, n + 1);
            bridged[i] = bridged[j] = 1;
            net.bridges.push({ a: i, b: j, step });
            break search;
          }
        }
      }
    }
    const c = ncy * nCols + ncx;
    nNext[i] = nHead[c];
    nHead[c] = i;
    return i;
  };

  roots.forEach(([rx, ry], r) => add(rx * w, ry * h, -1, r));
  net.stepEnd.push(net.count);

  const dirX = new Float32Array(max);
  const dirY = new Float32Array(max);
  const touched: number[] = [];
  let idle = 0;
  for (step = 1; step < 4000 && aliveCount > 0 && idle < 6; step++) {
    touched.length = 0;
    for (let a = 0; a < A; a++) {
      const n = closest[a];
      if (n < 0 || !alive[a]) continue;
      const len = Math.sqrt(closestD[a]);
      if (dirX[n] === 0 && dirY[n] === 0) touched.push(n);
      dirX[n] += (ax[a] - net.nx[n]) / len;
      dirY[n] += (ay[a] - net.ny[n]) / len;
    }
    const before = net.count;
    for (const n of touched) {
      const jx = dirX[n] + (Math.random() - 0.5) * 0.35;
      const jy = dirY[n] + (Math.random() - 0.5) * 0.35;
      dirX[n] = 0;
      dirY[n] = 0;
      if (net.count >= max) continue;
      const len = Math.hypot(jx, jy);
      if (len < 1e-3) continue;
      add(net.nx[n] + (jx / len) * SEGMENT, net.ny[n] + (jy / len) * SEGMENT, n, tree[n]);
    }
    net.stepEnd.push(net.count);
    idle = net.count === before ? idle + 1 : 0;
  }
  // vastagság a belőle kinövő ágak száma alapján
  const desc = new Float32Array(net.count);
  for (let i = net.count - 1; i >= roots.length; i--) desc[net.parent[i]] += desc[i] + 1;
  for (let i = roots.length; i < net.count; i++) {
    net.width[i] = Math.min(MAX_WIDTH, TIP_WIDTH + WIDTH_GAIN * Math.sqrt(desc[i]));
  }
  return net;
}


/** Fehér → világoszöld (#00FF2A) a csomóponttól való távolság szerint. */
function colorLevel(depth: number, grad: number) {
  const f = Math.min(1, depth / grad);
  return Math.round(Math.pow(f, 0.85) * (COLOR_LEVELS - 1));
}
const COLORS = Array.from({ length: COLOR_LEVELS }, (_, k) => {
  const f = k / (COLOR_LEVELS - 1);
  return `rgb(${Math.round(255 * (1 - f))},255,${Math.round(255 - 213 * f)})`;
});

export default function ForestArt() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [roots, setRoots] = useState<Root[]>([]);

  // a kiindulópontok minden betöltéskor máshol vannak
  useEffect(() => setRoots(randomRoots()), []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx || !roots.length) return;
    const section = wrap.closest("section") ?? wrap;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let net: Net;
    let lineScale = 1;
    let drawnStep = -1;
    let raf = 0;
    let lastWidth = 0;

    const drawSteps = (from: number, to: number) => {
      // from < s <= to lépések szakaszai, vastagság és szín szerint csoportosítva
      const lo = from < 0 ? roots.length : net.stepEnd[from];
      const hi = net.stepEnd[to];
      const buckets = new Map<number, number[]>();
      const push = (key: number, v: number) => {
        const b = buckets.get(key);
        if (b) b.push(v);
        else buckets.set(key, [v]);
      };
      for (let i = lo; i < hi; i++) {
        const d = net.depth[i];
        push(Math.round(net.width[i] * 4) * 100 + colorLevel(d, net.gradDepth), i);
      }
      net.bridges.forEach((br, bi) => {
        if (br.step > from && br.step <= to) {
          const d = Math.max(net.depth[br.a], net.depth[br.b]);
          const wd = Math.min(net.width[br.a], net.width[br.b]);
          push(Math.round(wd * 4) * 100 + colorLevel(d, net.gradDepth), -1 - bi);
        }
      });
      ctx.lineCap = "round";
      for (const [key, list] of buckets) {
        ctx.lineWidth = (Math.floor(key / 100) / 4) * lineScale;
        ctx.strokeStyle = COLORS[key % 100];
        ctx.beginPath();
        for (const v of list) {
          const a = v >= 0 ? net.parent[v] : net.bridges[-1 - v].a;
          const b = v >= 0 ? v : net.bridges[-1 - v].b;
          ctx.moveTo(net.nx[a], net.ny[a]);
          ctx.lineTo(net.nx[b], net.ny[b]);
        }
        ctx.stroke();
      }
    };

    const progress = () => {
      if (reduceMotion) return 1;
      // vízszintes görgetés: a szakasz negyede beúszott → 0, teljesen a képen van → 1
      const r = section.getBoundingClientRect();
      const vw = window.innerWidth;
      const p = (vw - 0.25 * r.width - r.left) / Math.max(1, 0.75 * r.width);
      return Math.min(1, Math.max(0, p));
    };

    const render = () => {
      raf = 0;
      // a kirajzolt vonalmennyiség arányos a görgetéssel (nem a lépésszám)
      const last = net.stepEnd.length - 1;
      const want = roots.length + progress() * (net.count - roots.length);
      let target = 0;
      while (target < last && net.stepEnd[target] < want) target++;
      if (target === drawnStep) return;
      if (target < drawnStep) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawnStep = -1;
      }
      drawSteps(drawnStep, target);
      drawnStep = target;
    };

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      if (Math.abs(rect.width - lastWidth) < 1) return;
      lastWidth = rect.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lineScale = Math.max(0.45, Math.min(1, rect.width / 900));
      net = simulate(rect.width, rect.height, roots);
      ctx.clearRect(0, 0, rect.width, rect.height);
      drawnStep = -1;
      render();
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(setup, 200);
    };

    setup();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hscroll", render); // a vízszintes sáv elmozdult
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hscroll", render);
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [roots]);

  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div
      ref={wrapRef}
      className={styles.forestArea}
      style={{ left: pct(AREA.x, 1920), top: pct(AREA.y, 1080), width: pct(AREA.w, 1920), height: pct(AREA.h, 1080) }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className={styles.forestCanvas} />
      {roots.map(([x, y, size], i) => (
        <span
          key={i}
          className={styles.forestNode}
          style={{ left: pct(x, 1), top: pct(y, 1), width: `max(${pct(NODE_SIZE * (0.6 + 0.45 * size), AREA.w)}, 5px)` }}
        />
      ))}
    </div>
  );
}
