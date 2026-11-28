"use client";

import { useEffect, useRef } from "react";

// A Figma "Vector 1" íve (217×2026-es viewBox). A pont görgetésre végigmegy rajta,
// a vonal csak a pont mögött (a már bejárt szakaszon) látszik.
const PATH =
  "M61.021 0.30188C32.521 90.3019 -7.37901 315.002 61.021 493.802C146.521 717.302 210.021 695.802 215.021 937.802C219.021 1131.4 95.021 1458.14 32.521 1597.3C3.35433 1707.97 -31.779 1948.3 61.021 2024.3";

type Props = {
  className?: string;
  /** Ennek az elemnek a görgetése alapján halad a pont. */
  trackRef: React.RefObject<HTMLElement | null>;
};

export default function ScrollCurve({ className, trackRef }: Props) {
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const path = pathRef.current;
    const dot = dotRef.current;
    const track = trackRef.current;
    if (!path || !dot || !track) return;

    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length} ${length}`;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0, amikor a szakasz teteje a képernyő közepén van; 1, amikor az alja ér oda.
      const raw = (vh / 2 - rect.top) / rect.height;
      const progress = Math.min(1, Math.max(0, raw));
      const drawn = length * progress;
      path.style.strokeDashoffset = `${length - drawn}`;
      const p = path.getPointAtLength(drawn);
      dot.setAttribute("cx", `${p.x}`);
      dot.setAttribute("cy", `${p.y}`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [trackRef]);

  return (
    <svg
      className={className}
      viewBox="0 0 217 2026"
      width={217}
      height={2026}
      fill="none"
      overflow="visible"
      aria-hidden="true"
    >
      <path ref={pathRef} d={PATH} stroke="#D9FD83" strokeWidth={2} />
      <circle ref={dotRef} cx={61.021} cy={0.3} r={9} fill="#D9FD83" />
    </svg>
  );
}
