"use client";

import { motion, type HTMLMotionProps, type Variants } from "motion/react";

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

type StaggerChildrenProps = HTMLMotionProps<"div"> & {
  /** Seconds between each child starting. */
  stagger?: number;
  /** HTML tag to render, e.g. "ol" for a numbered list (items then use as="li"). */
  as?: "div" | "ol" | "ul";
};

// Reveals its <StaggerItem> children one after another when scrolled into view.
// Usage:
//   <StaggerChildren className="grid grid-cols-3 gap-4">
//     <StaggerItem>…</StaggerItem>
//     <StaggerItem>…</StaggerItem>
//   </StaggerChildren>
// For a list: <StaggerChildren as="ol"> with <StaggerItem as="li">.
export function StaggerChildren({
  stagger = 0.08,
  as = "div",
  children,
  ...props
}: StaggerChildrenProps) {
  const Component = motion[as] as typeof motion.div;
  return (
    <Component
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger } } }}
      {...props}
    >
      {children}
    </Component>
  );
}

type StaggerItemProps = HTMLMotionProps<"div"> & { as?: "div" | "li" };

export function StaggerItem({ as = "div", children, ...props }: StaggerItemProps) {
  const Component = motion[as] as typeof motion.div;
  return (
    <Component variants={itemVariants} {...props}>
      {children}
    </Component>
  );
}
