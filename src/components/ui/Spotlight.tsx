"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

interface SpotlightProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: string;
}

/** Card whose surface is lit by a soft light that follows the cursor. */
export function Spotlight({
  glow = "rgba(107,255,158,0.13)",
  className,
  children,
  ...rest
}: SpotlightProps) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={cn("spot rounded-3xl", className)}
      style={{ "--spot": glow } as React.CSSProperties}
      {...rest}
    >
      {children}
    </div>
  );
}
