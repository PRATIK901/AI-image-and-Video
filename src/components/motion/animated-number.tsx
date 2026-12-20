"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

const format = (value: number) => Math.round(value).toLocaleString("en-IN");

/**
 * A number that counts to its new value when it changes (credits, prices). It starts at
 * `value`, so the server's HTML is already right; pass `from` to count up when it first shows
 * (only for numbers the browser loads itself). Reduced motion: the new number shows at once.
 * Screen readers only get the final number.
 */
export function AnimatedNumber({
  value,
  from,
  className,
}: {
  value: number;
  from?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const current = useMotionValue(from ?? value);
  const text = useTransform(current, format);

  useEffect(() => {
    const controls = animate(current, value, {
      duration: reduceMotion ? 0 : 0.8,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [current, value, reduceMotion]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">{format(value)}</span>
      <motion.span aria-hidden>{text}</motion.span>
    </span>
  );
}
