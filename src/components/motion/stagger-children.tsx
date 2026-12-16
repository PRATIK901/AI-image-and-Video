"use client";

import { motion, type HTMLMotionProps, type Variants } from "motion/react";

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

type StaggerChildrenProps = HTMLMotionProps<"div"> & {
  /** Seconds between each child starting. */
  stagger?: number;
};

// Reveals its <StaggerItem> children one after another when scrolled into view.
// Usage:
//   <StaggerChildren className="grid grid-cols-3 gap-4">
//     <StaggerItem>…</StaggerItem>
//     <StaggerItem>…</StaggerItem>
//   </StaggerChildren>
export function StaggerChildren({ stagger = 0.08, children, ...props }: StaggerChildrenProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger } } }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div variants={itemVariants} {...props}>
      {children}
    </motion.div>
  );
}
