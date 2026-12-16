"use client";

import { motion, type HTMLMotionProps } from "motion/react";

type FadeInProps = HTMLMotionProps<"div"> & {
  /** Seconds to wait before starting. */
  delay?: number;
  /** How far (px) it slides up while fading in. */
  y?: number;
};

// Fades + slides its content in once, when it scrolls into view.
// Usage: <FadeIn delay={0.1}><h2>Hello</h2></FadeIn>
export function FadeIn({ delay = 0, y = 16, children, ...props }: FadeInProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
