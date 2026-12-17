import {
  CaptionsIcon,
  GlobeIcon,
  ImagesIcon,
  LanguagesIcon,
  LinkIcon,
  PaletteIcon,
  PartyPopperIcon,
  RectangleVerticalIcon,
  SparklesIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react";
import { featuresContent } from "@config/landing";
import { SectionHeading } from "@/components/marketing/section-heading";
import { StaggerChildren, StaggerItem } from "@/components/motion/stagger-children";
import { cn } from "@/lib/utils";

// Icon + size of each card. "big" = 2×2, "wide" = 2 columns, default = 1 cell.
// Big and wide cards also get a small picture (see FeatureVisual).
const layout: Record<string, { icon: LucideIcon; size?: "big" | "wide" }> = {
  presenters: { icon: UsersRoundIcon, size: "big" },
  voices: { icon: LanguagesIcon, size: "wide" },
  hooks: { icon: SparklesIcon },
  import: { icon: LinkIcon },
  captions: { icon: CaptionsIcon, size: "wide" },
  "brand-kit": { icon: PaletteIcon },
  formats: { icon: RectangleVerticalIcon },
  translate: { icon: GlobeIcon },
  images: { icon: ImagesIcon },
  festivals: { icon: PartyPopperIcon, size: "wide" },
};

const sizeClasses = {
  big: "sm:col-span-2 lg:row-span-2",
  wide: "sm:col-span-2",
};

// Decorative initials for the presenters card (real AI faces will replace these).
const presenterInitials = ["AS", "RO", "ME", "KA", "PR", "DV", "ZO", "LI", "AR", "NE", "SA", "JO"];
const avatarTints = ["bg-brand-violet/25", "bg-brand-cyan/20", "bg-white/10"];
// Heights (in %) of the voice waveform bars.
const waveBars = [40, 70, 55, 90, 65, 100, 75, 50, 85, 60, 95, 45, 70, 55, 80, 40, 65, 90, 50, 75];

// Extra picture for the bigger cards (decorative).
function FeatureVisual({ id }: { id: string }) {
  if (id === "presenters") {
    return (
      <div className="mt-6 flex h-full flex-col justify-end">
        <div className="flex flex-wrap gap-2.5">
          {presenterInitials.map((initials, index) => (
            <span
              key={initials}
              className={cn(
                "grid size-11 place-items-center rounded-full text-xs font-semibold text-foreground/80 ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none sm:size-12",
                avatarTints[index % avatarTints.length],
              )}
            >
              {initials}
            </span>
          ))}
        </div>
        <p className="mt-6 text-brand-gradient font-heading text-6xl font-bold sm:text-7xl">
          {featuresContent.presenterCount}
        </p>
        <p className="text-sm text-muted-foreground">AI presenters and growing</p>
      </div>
    );
  }
  if (id === "voices") {
    return (
      <div className="mt-5 flex items-center gap-4">
        <div className="flex h-10 flex-1 items-center gap-[3px]">
          {waveBars.map((height, index) => (
            <span
              key={index}
              className="w-full origin-center animate-wave rounded-full bg-brand-gradient motion-reduce:animate-none"
              style={{ height: `${height}%`, animationDelay: `${(index % 7) * 0.12}s` }}
            />
          ))}
        </div>
        <div className="flex shrink-0 gap-1.5">
          {["EN", "हिं", "HI-EN"].map((language) => (
            <span
              key={language}
              className="rounded-full border border-border bg-white/[0.04] px-2 py-0.5 text-xs"
            >
              {language}
            </span>
          ))}
        </div>
      </div>
    );
  }
  if (id === "captions") {
    return (
      <p className="mt-5 text-lg leading-relaxed font-bold sm:text-xl">
        Here&apos;s what&apos;s{" "}
        <span className="rounded-md bg-brand-gradient px-1.5 text-primary-foreground">inside</span>{" "}
        <span className="text-muted-foreground/70">the box</span>
      </p>
    );
  }
  if (id === "festivals") {
    return (
      <ul className="mt-5 flex flex-wrap gap-2">
        {featuresContent.festivals.map((festival) => (
          <li
            key={festival}
            className="rounded-full border border-border bg-white/[0.04] px-3 py-1 text-xs text-foreground/90 transition-colors group-hover:border-brand-violet/40"
          >
            {festival}
          </li>
        ))}
      </ul>
    );
  }
  return null;
}

// Asymmetric "bento" grid of glass feature cards with hover lift + glow.
export function FeaturesBento() {
  const { eyebrow, title, description, items } = featuresContent;

  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          id="features-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <StaggerChildren
          as="ul"
          stagger={0.06}
          className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {items.map((item) => {
            const { icon: Icon, size } = layout[item.id] ?? { icon: SparklesIcon };
            return (
              <StaggerItem
                as="li"
                key={item.id}
                className={cn(
                  "group relative isolate flex flex-col overflow-hidden rounded-2xl glass p-6 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:glow-brand motion-reduce:transition-none",
                  size && sizeClasses[size],
                )}
              >
                {/* Soft brand light that fades in on hover */}
                <div
                  aria-hidden
                  className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,color-mix(in_oklab,var(--brand-violet)_22%,transparent),transparent_60%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
                <span className="grid size-11 place-items-center rounded-xl bg-brand-gradient text-primary-foreground shadow-[0_0_24px_-8px_var(--brand-violet)]">
                  <Icon
                    aria-hidden
                    className="size-5 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none"
                  />
                </span>
                <h3 className={cn("mt-5 font-semibold", size === "big" ? "text-2xl" : "text-lg")}>
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-pretty text-muted-foreground">{item.description}</p>
                {size && (
                  <div aria-hidden className="flex-1">
                    <FeatureVisual id={item.id} />
                  </div>
                )}
              </StaggerItem>
            );
          })}
        </StaggerChildren>
      </div>
    </section>
  );
}
