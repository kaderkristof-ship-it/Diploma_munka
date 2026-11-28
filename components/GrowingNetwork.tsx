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
const AREA_PER_ATTRACTOR = 220; // px² / vonzópont, kisebb = sűrűbb háló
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
  grid: Map<number, number[]>; // térbeli rács az ágpontokhoz
  cell: number;
  cols: number;
};

function key(sim: Sim, x: number, y: number) {
  const cx = Math.floor(x / sim.cell);
  const cy = Math.floor(y / sim.cell);
  return cy * sim.cols + cx;
}

function addNode(sim: Sim, x: number, y: number, parent: number) {
  const i = sim.count++;
  sim.nx[i] = x;
  sim.ny[i] = y;
  sim.parent[i] = parent;
  sim.depth[i] = parent < 0 ? 0 : sim.depth[parent] + 1;
  const k = key(sim, x, y);
  const bucket = sim.grid.get(k);
  if (bucket) bucket.push(i);
  else sim.grid.set(k, [i]);
  return i;
}

function createSim(w: number, h: number): Sim {
  const attractors = Math.round((w * h) / AREA_PER_ATTRACTOR);
  const maxNodes = attractors * 4 + 64;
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
    grid: new Map(),
    cell: ATTRACT,
    cols: Math.ceil(w / ATTRACT) + 1,
  };
  for (let i = 0; i < attractors; i++) {
    sim.ax[i] = Math.random() * w;
    sim.ay[i] = Math.random() * h;
  }
  const roots = Math.max(3, Math.round((w * h) / 160000));
  for (let r = 0; r < roots; r++) {
    addNode(sim, Math.random() * w, Math.random() * h, -1);
  }
  return sim;
}

/** Egy növekedési lépés. Visszaadja az új szakaszok indexeit. */
function step(sim: Sim): number[] {
  const dirX = new Map<number, number>();
  const dirY = new Map<number, number>();
  const attractSq = ATTRACT * ATTRACT;
  const killSq = KILL * KILL;

  for (let a = 0; a < sim.ax.length; a++) {
    if (!sim.alive[a]) continue;
    const x = sim.ax[a];
    const y = sim.ay[a];
    const cx = Math.floor(x / sim.cell);
    const cy = Math.floor(y / sim.cell);
    let best = -1;
    let bestD = attractSq;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const bucket = sim.grid.get((cy + oy) * sim.cols + (cx + ox));
        if (!bucket) continue;
        for (const n of bucket) {
          const dx = x - sim.nx[n];
          const dy = y - sim.ny[n];
          const d = dx * dx + dy * dy;
          if (d < bestD) {
            bestD = d;
            best = n;
          }
        }
      }
    }
    if (best < 0) continue;
    if (bestD < killSq) {
      sim.alive[a] = 0;
      sim.aliveCount--;
      continue;
    }
    const len = Math.sqrt(bestD);
    dirX.set(best, (dirX.get(best) ?? 0) + (x - sim.nx[best]) / len);
    dirY.set(best, (dirY.get(best) ?? 0) + (y - sim.ny[best]) / len);
  }

  const added: number[] = [];
  for (const [n, sx] of dirX) {
    if (sim.count >= sim.nx.length) break;
    const sy = dirY.get(n) ?? 0;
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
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
