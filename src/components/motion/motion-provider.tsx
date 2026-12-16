"use client";

import { MotionConfig } from "motion/react";

// Wraps the whole app (see layout.tsx). reducedMotion="user" means: if the visitor
// turned on "reduce motion" in their phone/computer settings, Motion skips movement
// (slides, scales) and keeps only gentle fades.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
