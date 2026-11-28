"use client";

import { useEffect, useRef } from "react";

// A Figma "Vector 1" íve (219×2027-es viewBox). A pont görgetésre végigmegy rajta,
// a vonal csak a pont mögött (a már bejárt szakaszon) látszik.
const PATH =
  "M62.021 0.60376C33.521 90.6038 -6.37901 315.304 62.021 494.104C147.521 717.604 211.021 696.104 216.021 938.104C220.021 1131.7 96.021 1458.44 33.521 1597.6C4.35433 1708.27 -30.779 1948.6 62.021 2024.6";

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
      viewBox="0 0 219 2027"
      width={219}
      height={2027}
      fill="none"
      overflow="visible"
      aria-hidden="true"
    >
      <path ref={pathRef} d={PATH} stroke="#D9FD83" strokeWidth={4} />
      <circle ref={dotRef} cx={62.021} cy={0.6} r={17} fill="#D9FD83" />
    </svg>
  );
}
