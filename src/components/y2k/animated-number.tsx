"use client";

import * as React from "react";

import { prefersReducedMotion } from "@/lib/motion";

type AnimatedNumberProps = {
  value: number;
  durationMs?: number;
  className?: string;
};

export function AnimatedNumber({
  value,
  durationMs = 900,
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    if (prefersReducedMotion() || value <= 0) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [durationMs, value]);

  return (
    <span className={className} aria-label={String(value)}>
      {display}
    </span>
  );
}
