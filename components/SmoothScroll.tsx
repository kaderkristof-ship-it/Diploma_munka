"use client";

import { useEffect } from "react";
import gsap from "gsap";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/**
 * Az egész oldal sima görgetése (Lenis, a GSAP órájával hajtva), és a szövegek
 * késleltetése a vízszintes részen: a szövegek egy kicsit lemaradnak a görgetéstől, majd utolérik.
 *
 * A lemaradást a --lag CSS-változó adja (px): a görgetés helye és egy GSAP-pal
 * késleltetett másolata közti különbség. A vízszintes részen a sáv pontosan
 * annyit mozdul, amennyit görgetünk, így ugyanaz az érték mindkét irányban jó.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    const lagged = { y: window.scrollY };
    const follow = gsap.quickTo(lagged, "y", { duration: 0.9, ease: "power3.out" });
    const root = document.documentElement;
    let last = NaN;

    const tick = (time: number) => {
      lenis.raf(time * 1000);
      const y = window.scrollY;
      follow(y);
      // ne csússzanak el túl messzire gyors görgetésnél se
      const max = window.innerWidth * 0.12;
      const lag = Math.max(-max, Math.min(max, y - lagged.y));
      const rounded = Math.round(lag * 10) / 10;
      if (rounded !== last) {
        last = rounded;
        root.style.setProperty("--lag", `${rounded}px`);
      }
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      root.style.removeProperty("--lag");
    };
  }, []);

  return null;
}
