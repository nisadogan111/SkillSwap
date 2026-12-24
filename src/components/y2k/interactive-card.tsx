"use client";

import * as React from "react";

import { isCoarsePointer, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

type InteractiveCardProps = {
  children: React.ReactNode;
  className?: string;
};

export function InteractiveCard({ children, className }: InteractiveCardProps) {
  const ref = React.useRef<HTMLDivElement>(null);

  const reset = React.useCallback(() => {
    const node = ref.current;
    if (!node) return;
    node.style.setProperty("--tilt-x", "0deg");
    node.style.setProperty("--tilt-y", "0deg");
    node.style.setProperty("--spot-x", "50%");
    node.style.setProperty("--spot-y", "20%");
    node.dataset.active = "false";
  }, []);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || isCoarsePointer()) return;
    const rect = node.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const tiltY = ((x / rect.width) - 0.5) * 8;
    const tiltX = ((y / rect.height) - 0.5) * -8;
    node.style.setProperty("--spot-x", `${x}px`);
    node.style.setProperty("--spot-y", `${y}px`);
    node.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
    node.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
    node.dataset.active = "true";
  };

  return (
    <div
      ref={ref}
      className={cn("interactive-card", className)}
      data-active="false"
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
    >
      {children}
    </div>
  );
}
