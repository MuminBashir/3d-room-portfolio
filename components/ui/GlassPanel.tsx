import type { HTMLAttributes } from "react";

/** Floating smoked-glass surface used for panels and overlays. */
export default function GlassPanel({ className = "", children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`glass-strong edge-glow ${className}`}>
      {children}
    </div>
  );
}
