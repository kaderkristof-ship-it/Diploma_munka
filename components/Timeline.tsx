"use client";

import { useRef } from "react";
import GrowingNetwork from "./GrowingNetwork";
import ScrollCurve from "./ScrollCurve";

export default function Timeline({
  className,
  curveClassName,
  networkClassName,
}: {
  className?: string;
  curveClassName?: string;
  networkClassName?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref} className={className} aria-hidden="true">
      <GrowingNetwork className={networkClassName} />
      <ScrollCurve className={curveClassName} trackRef={ref} />
    </section>
  );
}
