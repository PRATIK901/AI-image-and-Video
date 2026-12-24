"use client";

import { LazyMotion, MotionConfig } from "motion/react";

// The animation code arrives in its own file after the page has shown (smaller first download).
const loadFeatures = () => import("./motion-features").then((module) => module.default);

// Wraps the whole app (see layout.tsx).
// - LazyMotion + `strict`: animated elements are written <m.div> (not <motion.div>, which would
//   bundle every feature again); `strict` throws in development if one slips in.
// - reducedMotion="user": if the visitor turned on "reduce motion" in their phone/computer
//   settings, Motion skips movement (slides, scales) and keeps only gentle fades.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
