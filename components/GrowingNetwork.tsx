"use client";

import { useEffect, useRef } from "react";

/**
 * Növekvő, elágazó vonalhálózat ("space colonization" algoritmus).
 * Véletlenszerű vonzópontokat szórunk szét, és néhány kezdőpontból ágak nőnek
 * feléjük. Ha a hálózat kitöltötte a felületet, elhalványul és újrakezdődik.
 */

const LINE_COLOR = "#d9fd83";
const BG_COLOR = "#171715";

const SEGMENT = 4; // egy új ágszakasz hossza (px)
const ATTRACT = 36; // ekkora távolságból húz egy vonzópont (px)
const KILL = 7; // ennyire megközelítve a vonzópont "elfogy" (px)
const AREA_PER_ATTRACTOR = 240; // px² / vonzópont, kisebb = sűrűbb háló
const STEPS_PER_FRAME = 2;
// Vonalvastagság: a kezdőpontoknál vastag, kifelé haladva vékonyodik
const ROOT_WIDTH = 3.2;
const TIP_WIDTH = 0.5;
const TAPER = 22; // ennyi lépés után nagyjából harmadára vékonyodik
function widthAt(depth: number) {
  return TIP_WIDTH + (ROOT_WIDTH - TIP_WIDTH) * Math.exp(-depth / TAPER);
}
const HOLD_MS = 1600; // ennyi ideig marad kész állapotban
const FADE_MS = 900;

type Sim = {
  w: number;
  h: number;
  nx: Float32Array; // ágpontok x
  ny: Float32Array; // ágpontok y
  parent: Int32Array;
  depth: Int32Array; // hány lépésre van a kezdőponttól
  count: number;
  ax: Float32Array; // vonzópontok
  ay: Float32Array;
  alive: Uint8Array;
  aliveCount: number;
  // Minden vonzópont megjegyzi a hozzá legközelebbi ágpontot. Így lépésenként csak az
  // új ágpontok környékét kell átnézni, nem az egész hálót (ettől nem szaggat).
  closest: Int32Array;
  closestD: Float32Array;
  // statikus rács a vonzópontokhoz (láncolt lista: cellafej + következő)
  cellHead: Int32Array;
  cellNext: Int32Array;
  cols: number;
  rows: number;
  // lépésenkénti irány-összegzés újrahasznosított tömbökben
  dirX: Float32Array;
  dirY: Float32Array;
  touched: Int32Array;
};

const ATTRACT_SQ = ATTRACT * ATTRACT;
const KILL_SQ = KILL * KILL;

function addNode(sim: Sim, x: number, y: number, parent: number) {
  const i = sim.count++;
  sim.nx[i] = x;
  sim.ny[i] = y;
  sim.parent[i] = parent;
  sim.depth[i] = parent < 0 ? 0 : sim.depth[parent] + 1;

  // a környező vonzópontok legközelebbi ágpontjának frissítése
  const cx = Math.floor(x / ATTRACT);
  const cy = Math.floor(y / ATTRACT);
  for (let gy = cy - 1; gy <= cy + 1; gy++) {
    if (gy < 0 || gy >= sim.rows) continue;
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      if (gx < 0 || gx >= sim.cols) continue;
      for (let a = sim.cellHead[gy * sim.cols + gx]; a >= 0; a = sim.cellNext[a]) {
        if (!sim.alive[a]) continue;
        const dx = sim.ax[a] - x;
        const dy = sim.ay[a] - y;
        const d = dx * dx + dy * dy;
        if (d < KILL_SQ) {
          sim.alive[a] = 0;
          sim.aliveCount--;
        } else if (d < ATTRACT_SQ && d < sim.closestD[a]) {
          sim.closestD[a] = d;
          sim.closest[a] = i;
        }
      }
    }
  }
  return i;
}

function createSim(w: number, h: number): Sim {
  const attractors = Math.round((w * h) / AREA_PER_ATTRACTOR);
  const maxNodes = attractors * 4 + 64;
  const cols = Math.ceil(w / ATTRACT) + 1;
  const rows = Math.ceil(h / ATTRACT) + 1;
  const sim: Sim = {
    w,
    h,
    nx: new Float32Array(maxNodes),
    ny: new Float32Array(maxNodes),
    parent: new Int32Array(maxNodes),
    depth: new Int32Array(maxNodes),
    count: 0,
    ax: new Float32Array(attractors),
    ay: new Float32Array(attractors),
    alive: new Uint8Array(attractors).fill(1),
    aliveCount: attractors,
    closest: new Int32Array(attractors).fill(-1),
    closestD: new Float32Array(attractors).fill(Infinity),
    cellHead: new Int32Array(cols * rows).fill(-1),
    cellNext: new Int32Array(attractors),
    cols,
    rows,
    dirX: new Float32Array(maxNodes),
    dirY: new Float32Array(maxNodes),
    touched: new Int32Array(maxNodes),
  };
  for (let a = 0; a < attractors; a++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    sim.ax[a] = x;
    sim.ay[a] = y;
    const c = Math.floor(y / ATTRACT) * cols + Math.floor(x / ATTRACT);
    sim.cellNext[a] = sim.cellHead[c];
    sim.cellHead[c] = a;
  }
  const roots = Math.max(3, Math.round((w * h) / 160000));
  for (let r = 0; r < roots; r++) {
    addNode(sim, Math.random() * w, Math.random() * h, -1);
  }
  return sim;
}

/** Egy növekedési lépés. Visszaadja az új szakaszok indexeit. */
function step(sim: Sim): number[] {
  let touchedCount = 0;
  for (let a = 0; a < sim.ax.length; a++) {
    const n = sim.closest[a];
    if (n < 0 || !sim.alive[a]) continue;
    const len = Math.sqrt(sim.closestD[a]);
    if (sim.dirX[n] === 0 && sim.dirY[n] === 0) sim.touched[touchedCount++] = n;
    sim.dirX[n] += (sim.ax[a] - sim.nx[n]) / len;
    sim.dirY[n] += (sim.ay[a] - sim.ny[n]) / len;
  }

  const added: number[] = [];
  for (let t = 0; t < touchedCount; t++) {
    const n = sim.touched[t];
    const sx = sim.dirX[n];
    const sy = sim.dirY[n];
    sim.dirX[n] = 0;
    sim.dirY[n] = 0;
    if (sim.count >= sim.nx.length) continue;
    // kis véletlen rezgés, hogy az ágak organikusabbak legyenek
    const jx = sx + (Math.random() - 0.5) * 0.35;
    const jy = sy + (Math.random() - 0.5) * 0.35;
    const len = Math.hypot(jx, jy);
    if (len < 1e-3) continue;
    const x = sim.nx[n] + (jx / len) * SEGMENT;
    const y = sim.ny[n] + (jy / len) * SEGMENT;
    added.push(addNode(sim, x, y, n));
  }
  return added;
}

export default function GrowingNetwork({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sim: Sim;
    let raf = 0;
    let visible = false;
    let phase: "grow" | "hold" | "fade" = "grow";
    let phaseStart = 0;
    let idleSteps = 0;

    const clear = () => {
      ctx.globalAlpha = 1;
      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, sim.w, sim.h);
    };

    const drawSegments = (ids: number[]) => {
      ctx.strokeStyle = LINE_COLOR;
      ctx.lineCap = "round";
      // vastagság szerint csoportosítva rajzolunk, hogy kevés stroke() hívás legyen
      const buckets = new Map<number, number[]>();
      for (const i of ids) {
        if (sim.parent[i] < 0) continue;
        const w = Math.round(widthAt(sim.depth[i]) * 4) / 4;
        const b = buckets.get(w);
        if (b) b.push(i);
        else buckets.set(w, [i]);
      }
      for (const [w, list] of buckets) {
        ctx.lineWidth = w;
        ctx.beginPath();
        for (const i of list) {
          const p = sim.parent[i];
          ctx.moveTo(sim.nx[p], sim.ny[p]);
          ctx.lineTo(sim.nx[i], sim.ny[i]);
        }
        ctx.stroke();
      }
    };

    const reset = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = Math.round(rect.width * dpr);
      const ch = Math.round(rect.height * dpr);
      // a vászon újrafoglalása drága, ezért csak méretváltozáskor csináljuk
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sim = createSim(rect.width, rect.height);
      clear();
      phase = "grow";
      idleSteps = 0;
      if (reduceMotion) {
        // mozgáscsökkentés esetén egyből a kész hálót mutatjuk
        for (let s = 0; s < 2000; s++) {
          const added = step(sim);
          drawSegments(added);
          if (!added.length) break;
        }
      }
    };

    const tick = (t: number) => {
      raf = 0;
      if (!visible) return;
      if (phase === "grow") {
        for (let s = 0; s < STEPS_PER_FRAME; s++) {
          const added = step(sim);
          drawSegments(added);
          idleSteps = added.length ? 0 : idleSteps + 1;
        }
        if (idleSteps > 6 || sim.aliveCount === 0) {
          phase = "hold";
          phaseStart = t;
        }
      } else if (phase === "hold") {
        if (t - phaseStart > HOLD_MS) {
          phase = "fade";
          phaseStart = t;
        }
      } else {
        // fokozatos elhalványulás a háttérszínbe
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = BG_COLOR;
        ctx.fillRect(0, 0, sim.w, sim.h);
        ctx.globalAlpha = 1;
        if (t - phaseStart > FADE_MS) reset();
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!raf && !reduceMotion) raf = requestAnimationFrame(tick);
    };

    reset();

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let lastWidth = canvas.getBoundingClientRect().width;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const w = canvas.getBoundingClientRect().width;
        // mobilon a címsor eltűnése is resize-t okoz: csak szélességváltozásra indulunk újra
        if (Math.abs(w - lastWidth) < 1) return;
        lastWidth = w;
        reset();
        start();
      }, 200);
    };
    window.addEventListener("resize", onResize);

    return () => {
      io.disconnect();
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
