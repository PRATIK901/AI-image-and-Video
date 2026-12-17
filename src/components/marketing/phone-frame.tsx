import { cn } from "@/lib/utils";

// Vertical (9:16) phone mockup. Put a <LazyVideo> or image inside; children are
// positioned against the screen, so overlays can use `absolute`.
export function PhoneFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[9/16] overflow-hidden rounded-[2rem] border-4 border-surface-elevated bg-surface shadow-2xl ring-1 shadow-black/60 ring-white/10",
        className,
      )}
    >
      {children}
      <span
        aria-hidden
        className="absolute top-2 left-1/2 z-20 h-2 w-14 -translate-x-1/2 rounded-full bg-black/70"
      />
    </div>
  );
}

// Small dark pill used on top of videos (language, "AI" label).
export function VideoChip({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className="rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur"
    >
      {children}
    </span>
  );
}
