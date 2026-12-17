import { FadeIn } from "@/components/motion/fade-in";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  /** Small label above the title, e.g. "How it works". */
  eyebrow: string;
  title: string;
  description?: string;
  /** id of the <h2>, so the section can point to it with aria-labelledby. */
  id: string;
  className?: string;
};

// Centered heading used at the top of each landing-page section.
export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  className,
}: SectionHeadingProps) {
  return (
    <FadeIn className={cn("mx-auto max-w-2xl text-center", className)}>
      <p className="text-sm font-semibold tracking-wide text-brand-violet uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-3 text-3xl font-bold text-balance sm:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base text-pretty text-muted-foreground sm:text-lg">{description}</p>
      )}
    </FadeIn>
  );
}
