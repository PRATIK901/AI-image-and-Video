"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type GlowCursorProps = {
  /** Diameter of the glow in px. */
  size?: number;
  className?: string;
};

// A soft violet light that follows the mouse inside its parent section (hero sections).
// - Only on devices with a real mouse (no effect on phones/touch screens).
// - Turned off completely when the visitor prefers reduced motion.
// Usage: put it inside a section with "relative isolate overflow-hidden":
//   <section className="relative isolate overflow-hidden"><GlowCursor />…</section>
export function GlowCursor({ size = 520, className }: GlowCursorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  // Raw mouse position, smoothed with a spring so the glow trails slightly.
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const smoothX = useSpring(x, { stiffness: 160, damping: 22, mass: 0.4 });
  const smoothY = useSpring(y, { stiffness: 160, damping: 22, mass: 0.4 });
  const opacity = useSpring(0, { stiffness: 120, damping: 20 });

  const background = useMotionTemplate`radial-gradient(${size}px circle at ${smoothX}px ${smoothY}px, rgb(155 107 255 / 0.16), rgb(34 211 238 / 0.06) 40%, transparent 70%)`;

  useEffect(() => {
    const parent = ref.current?.parentElement;
    const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!parent || reduceMotion || !hasMouse) return;

    const onMove = (event: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      x.set(event.clientX - rect.left);
      y.set(event.clientY - rect.top);
      opacity.set(1);
    };
    const onLeave = () => opacity.set(0);

    parent.addEventListener("pointermove", onMove);
    parent.addEventListener("pointerleave", onLeave);
    return () => {
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("pointerleave", onLeave);
    };
  }, [reduceMotion, x, y, opacity]);

  return (
    <motion.div
      ref={ref}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 -z-10", className)}
      style={{ background, opacity }}
    />
  );
}
