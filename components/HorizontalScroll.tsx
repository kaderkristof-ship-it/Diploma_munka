"use client";

import { useEffect, useRef } from "react";
import styles from "./HorizontalScroll.module.css";

/**
 * A hero után az oldal vízszintesre vált: a függőleges görgetés a szakaszokat
 * oldalra tolja. A külső doboz magassága adja a görgetési hosszt, a belső sáv
 * közben a képernyőhöz tapad (sticky) és vízszintesen elcsúszik.
 * Fölül végig látszik egy sáv, ami mutatja, melyik hálózatnál járunk.
 */

// A sáv helye a 1920×1080-as tervlapon (px)
const BAR = { x0: 262, x1: 1768.5, y: 34 }; // a terven 188-tól indul, de a hosszabb címek miatt kicsit jobbra kezdjük
const cq = (px: number) => `${((px / 1920) * 100).toFixed(3)}cqw`;

export default function HorizontalScroll({ labels, children }: { labels: string[]; children: React.ReactNode }) {
  const count = labels.length;
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);
  const markerRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;
    let raf = 0;
    let current = -1;

    const update = () => {
      raf = 0;
      const rect = outer.getBoundingClientRect();
      const distance = rect.height - window.innerHeight; // függőleges görgetési hossz
      const p = distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 0;
      const maxX = track.scrollWidth - window.innerWidth;
      track.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px,0,0)`;

      // haladásjelző: a vonal fehéren telik, az elért szakaszok jelölője kivilágosodik
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      const pos = p * (count - 1);
      markerRefs.current.forEach((m, i) => m?.classList.toggle(styles.reached, pos >= i - 0.02));
      const idx = Math.round(pos);
      if (idx !== current && labelRef.current) {
        current = idx;
        labelRef.current.textContent = `${String(idx + 1).padStart(2, "0")} - ${labels[idx]}`;
      }

      // a görgetésre figyelő effektek (pl. Erdő) az új helyzet után frissülnek
      window.dispatchEvent(new Event("hscroll"));
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [count, labels]);

  return (
    <div
      ref={outerRef}
      className={styles.outer}
      // annyi függőleges görgetés, amennyi a sáv vízszintes hossza
      style={{ height: `calc(100vh + ${count - 1} * 100vw)` }}
    >
      <div className={styles.sticky}>
        <div ref={trackRef} className={styles.track}>
          {children}
        </div>

        {/* A haladásjelző a tervlappal együtt skálázódik, de nem mozdul */}
        <div className={styles.overlay} aria-hidden="true">
          <div className={styles.overlayBoard}>
            <p ref={labelRef} className={styles.barLabel} style={{ left: cq(24), top: cq(22) }}>
              01 - {labels[0]}
            </p>
            <div
              className={styles.barLine}
              style={{ left: cq(BAR.x0), width: cq(BAR.x1 - BAR.x0), top: cq(BAR.y - 1.5) }}
            >
              <div ref={fillRef} className={styles.barFill} />
            </div>
            {labels.map((l, i) => (
              <span
                key={l}
                ref={(el) => {
                  markerRefs.current[i] = el;
                }}
                className={`${styles.barMarker} ${i === 0 ? styles.reached : ""}`}
                style={{ left: cq(BAR.x0 + ((BAR.x1 - BAR.x0) * i) / Math.max(1, count - 1)), top: cq(BAR.y) }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
