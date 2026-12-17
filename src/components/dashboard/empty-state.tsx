import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Friendly "nothing here yet" panel: glowing icon, title, one line, optional buttons. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative isolate flex flex-col items-center overflow-hidden rounded-2xl border border-dashed border-border-strong px-6 py-12 text-center",
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute top-0 left-1/2 -z-10 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-gradient opacity-15 blur-3xl"
      />
      <span className="grid size-14 place-items-center rounded-2xl glass shadow-[0_0_32px_-8px_var(--brand-violet)]">
        <Icon aria-hidden className="size-6 text-brand-cyan" />
      </span>
      <h2 className="mt-5 font-heading text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
