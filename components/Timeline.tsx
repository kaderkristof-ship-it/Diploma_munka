"use client";

import { useRef } from "react";
import ScrollCurve from "./ScrollCurve";

export default function Timeline({
  className,
  curveClassName,
}: {
  className?: string;
  curveClassName?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref} className={className} aria-hidden="true">
      <ScrollCurve className={curveClassName} trackRef={ref} />
    </section>
  );
}
