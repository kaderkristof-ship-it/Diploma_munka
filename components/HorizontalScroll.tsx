"use client";

import { useEffect, useRef } from "react";
import styles from "./HorizontalScroll.module.css";

/**
 * A hero után az oldal vízszintesre vált: a függőleges görgetés a szakaszokat
 * oldalra tolja. A külső doboz magassága adja a görgetési hosszt, a belső sáv
 * közben a képernyőhöz tapad (sticky) és vízszintesen elcsúszik.
 */
export default function HorizontalScroll({ count, children }: { count: number; children: React.ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const rect = outer.getBoundingClientRect();
      const distance = rect.height - window.innerHeight; // függőleges görgetési hossz
      const p = distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 0;
      const maxX = track.scrollWidth - window.innerWidth;
      track.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px,0,0)`;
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
  }, []);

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
      </div>
    </div>
  );
}
