import { PlayIcon } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@config/site";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  /** Where the logo links to (the marketing home page by default; /app inside the app). */
  href?: string;
  /** Show only the mark (collapsed sidebar). The name stays available to screen readers. */
  iconOnly?: boolean;
  /** Runs when the logo link is clicked (e.g. to close the mobile menu). */
  onClick?: () => void;
};

// Brand mark (gradient tile with a play icon) + brand name. Links to the home page.
export function Logo({ className, href = "/", iconOnly = false, onClick }: LogoProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={`${siteConfig.name} home`}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg font-heading text-lg font-bold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/60 touch:min-h-11",
        iconOnly && "justify-center touch:min-w-11",
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-lg bg-brand-gradient text-primary-foreground shadow-[0_0_20px_-6px_var(--brand-violet)]"
      >
        <PlayIcon className="size-4 fill-current" />
      </span>
      {!iconOnly && siteConfig.name}
    </Link>
  );
}
