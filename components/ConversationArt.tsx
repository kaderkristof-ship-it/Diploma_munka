"use client";

import { useEffect, useRef } from "react";
import { conversation } from "@/lib/artwork";
import styles from "./Artwork.module.css";

/**
 * Egy beszélgetés: a körkörös formák lassan lebegnek, és mindegyikben időnként
 * "végigfut a hang": a legkisebb belső formától kifelé egymás után jelennek meg a
 * gyűrűk, majd ugyanígy, belülről kifelé el is halványulnak. A formák egymástól
 * függetlenül, véletlenszerű időközönként szólalnak meg.
 */

const RINGS = 15;
const RING_STEP_MS = 85; // ennyivel később jelenik meg a következő (nagyobb) gyűrű
const FADE_IN_MS = 380;
const HOLD_MS = 500;
const FADE_OUT_MS = 650;
const GAP_MIN_MS = 300; // két megszólalás közti szünet egy formán belül
const GAP_MAX_MS = 2000;
const CYCLE_MS = 2 * (RINGS - 1) * RING_STEP_MS + FADE_IN_MS + HOLD_MS + FADE_OUT_MS;
const FLOAT_AMP = 16; // lebegés kilengése (px a terven)

type Ring = { x: number; y: number; sx: number; sy: number; cx: number; cy: number; w: number; color: string };

const GROUPS = conversation.map((g) => {
  const [ox, oy, ow, oh] = g.outer;
  const [ix, iy, iw, ih] = g.inner;
  const rings: Ring[] = Array.from({ length: RINGS }, (_, k) => {
    const t = k / (RINGS - 1); // 0 = legbelső, 1 = külső
    const x = ix + (ox - ix) * t;
    const y = iy + (oy - iy) * t;
    const sx = (iw + (ow - iw) * t) / ow;
    const sy = (ih + (oh - ih) * t) / oh;
    const green = Math.round(255 * t).toString(16).padStart(2, "0");
    const blue = Math.round(42 * t).toString(16).padStart(2, "0");
    return {
      x,
      y,
      sx,
      sy,
      cx: x + (ow * sx) / 2,
      cy: y + (oh * sy) / 2,
      // a vastagság a terv szerint 9 → 1 px; a skálázást kiegyenlítjük
      w: (9 - 8 * t) / ((sx + sy) / 2),
      color: `#00${green}${blue}`,
    };
  });
  return { d: g.d, rings };
});

const baseTransform = (r: Ring) => `translate(${r.x} ${r.y}) scale(${r.sx} ${r.sy})`;

const smooth = (p: number) => {
  const c = Math.min(1, Math.max(0, p));
  return c * c * (3 - 2 * c);
};

export default function ConversationArt() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // marad a statikus kép

    const groupEls = Array.from(svg.querySelectorAll<SVGGElement>("[data-group]"));
    const ringEls = groupEls.map((g) => Array.from(g.querySelectorAll<SVGPathElement>("path")));
    const r = Math.random;
    const state = GROUPS.map(() => ({
      start: -1, // az aktuális megszólalás kezdete
      fx: 0.00025 + 0.0003 * r(),
      fy: 0.00025 + 0.0003 * r(),
      px: r() * Math.PI * 2,
      py: r() * Math.PI * 2,
      ax: FLOAT_AMP * (0.6 + 0.4 * r()),
      ay: FLOAT_AMP * (0.6 + 0.4 * r()),
    }));

    // amíg nem szólal meg, nem látszik a forma
    ringEls.forEach((rings) => rings.forEach((el) => el.setAttribute("opacity", "0")));

    let started = false;
    let visible = false;
    let raf = 0;

    const draw = (t: number) => {
      GROUPS.forEach((g, gi) => {
        const s = state[gi];
        groupEls[gi].setAttribute(
          "transform",
          `translate(${(s.ax * Math.sin(t * s.fx + s.px)).toFixed(1)} ${(s.ay * Math.sin(t * s.fy + s.py)).toFixed(1)})`,
        );
        if (s.start < 0) return;
        let e = t - s.start;
        if (e > CYCLE_MS) {
          // véletlen szünet után újra megszólal
          s.start = t + GAP_MIN_MS + r() * (GAP_MAX_MS - GAP_MIN_MS);
          e = -1;
        }
        const outStart = (RINGS - 1) * RING_STEP_MS + FADE_IN_MS + HOLD_MS;
        g.rings.forEach((ring, k) => {
          const el = ringEls[gi][k];
          const appear = e < 0 ? 0 : smooth((e - k * RING_STEP_MS) / FADE_IN_MS);
          const vanish = e < 0 ? 0 : smooth((e - outStart - k * RING_STEP_MS) / FADE_OUT_MS);
          const a = appear * (1 - vanish);
          el.setAttribute("opacity", a.toFixed(3));
          // megjelenéskor a gyűrű kicsit kifelé tágul, mint egy hanghullám
          if (appear > 0 && appear < 1) {
            const m = 0.92 + 0.08 * appear;
            el.setAttribute(
              "transform",
              `translate(${ring.cx} ${ring.cy}) scale(${m.toFixed(3)}) translate(${-ring.cx} ${-ring.cy}) ${baseTransform(ring)}`,
            );
          } else if (el.dataset.scaled !== String(appear >= 1)) {
            el.setAttribute("transform", baseTransform(ring));
          }
          el.dataset.scaled = String(appear >= 1);
        });
      });
    };

    const tick = (t: number) => {
      raf = 0;
      draw(t);
      if (visible) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.3;
        if (visible && !started) {
          started = true;
          const now = performance.now();
          // a formák nem egyszerre, hanem szétszórva kezdenek
          state.forEach((s) => (s.start = now + r() * 2200));
        }
        if (visible && !raf) raf = requestAnimationFrame(tick);
      },
      { threshold: [0, 0.3] },
    );
    io.observe(svg);

    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <svg ref={svgRef} className={styles.stage} viewBox="0 0 1920 1080" fill="none" aria-hidden="true">
      {GROUPS.map((g, gi) => (
        <g key={gi} data-group="">
          {g.rings.map((ring, k) => (
            <path key={k} d={g.d} transform={baseTransform(ring)} stroke={ring.color} strokeWidth={ring.w} />
          ))}
        </g>
      ))}
    </svg>
  );
}
