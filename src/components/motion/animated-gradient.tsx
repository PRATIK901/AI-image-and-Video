import { cn } from "@/lib/utils";

// Soft violet + cyan glow blobs that slowly drift behind content.
// Pure CSS (no JavaScript), so it is cheap on phones.
// Stops moving when the visitor prefers reduced motion.
//
// Usage: put it inside a section with "relative isolate overflow-hidden":
//   <section className="relative isolate overflow-hidden">
//     <AnimatedGradient />
//     …content…
//   </section>
export function AnimatedGradient({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
    >
      <div className="absolute -top-1/3 left-[10%] size-[70vmax] animate-aurora rounded-full bg-brand-violet/20 blur-[120px] motion-reduce:animate-none" />
      <div className="absolute top-1/4 -right-1/4 size-[55vmax] animate-aurora rounded-full bg-brand-cyan/12 blur-[120px] [animation-delay:-9s] [animation-direction:alternate-reverse] motion-reduce:animate-none" />
      {/* Fade the bottom edge into the page background */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-background to-transparent" />
    </div>
  );
}
