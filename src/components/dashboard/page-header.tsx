import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { goBack, PageTransition } from "@/components/motion/page-transition";
import { cn } from "@/lib/utils";

// The parts every app page is built from, so titles, sections and spacing are the same
// everywhere: PageContainer → (BackLink) → PageHeader or PageTitle → SectionHeading.

/** The page's <h1>. */
export function PageTitle({ className, ...props }: React.ComponentProps<"h1">) {
  return (
    <h1
      className={cn(
        "font-heading text-2xl font-bold tracking-tight text-balance break-words sm:text-3xl",
        className,
      )}
      {...props}
    />
  );
}

/** Title row at the top of every app page, with optional buttons on the right. */
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <PageTitle>{title}</PageTitle>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** A section's <h2>, with an optional line under it and a link or buttons on the right. */
export function SectionHeading({
  id,
  description,
  action,
  className,
  children,
}: {
  /** For aria-labelledby on the section. */
  id?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", className)}>
      <div className="min-w-0">
        <h2 id={id} className="flex items-center gap-2 font-heading text-lg font-semibold">
          {children}
        </h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** "View all" next to a section heading. */
export function SectionLink(props: React.ComponentProps<typeof Link>) {
  return (
    <Link
      className="inline-flex items-center rounded text-sm text-muted-foreground underline-offset-4 transition-colors outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/60 touch:-my-2 touch:min-h-11 touch:min-w-11 touch:justify-end"
      {...props}
    />
  );
}

/** "← All ads" above the title of a page with one thing on it. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      transitionTypes={goBack}
      className="group mb-4 inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 touch:-mt-3 touch:mb-1 touch:min-h-11"
    >
      <ArrowLeftIcon
        aria-hidden
        className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
      />
      {children}
    </Link>
  );
}

/** Same width and padding on every app page, and the page transition. */
export function PageContainer({ children }: { children: React.ReactNode }) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</div>
    </PageTransition>
  );
}
