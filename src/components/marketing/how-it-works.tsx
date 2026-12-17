import {
  LinkIcon,
  RectangleVerticalIcon,
  SparklesIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react";
import * as motion from "motion/react-client";
import { howItWorksContent } from "@config/landing";
import { DemoCard } from "@/components/marketing/demo-card";
import { SectionHeading } from "@/components/marketing/section-heading";
import { StaggerChildren, StaggerItem } from "@/components/motion/stagger-children";

// Small picture shown at the bottom of each step card (decorative).
function StepVisual({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border bg-white/[0.03] px-3 py-2 text-xs text-muted-foreground">
        <LinkIcon className="size-3.5 shrink-0 text-brand-cyan" />
        <span className="truncate">yourstore.in/products/…</span>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {["हिंदी", "Hinglish", "English"].map((language) => (
          <span
            key={language}
            className="rounded-full border border-border bg-white/[0.03] px-2.5 py-1 text-xs text-foreground/90"
          >
            {language}
          </span>
        ))}
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="space-y-1.5">
        {["w-11/12", "w-3/4", "w-5/6"].map((width) => (
          <div key={width} className="flex items-center gap-2">
            <SparklesIcon className="size-3 shrink-0 text-brand-violet" />
            <div className={`h-2 rounded-full bg-white/10 ${width}`} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="flex items-end gap-2">
      {[
        { ratio: "9:16", className: "h-12 w-[27px]" },
        { ratio: "4:5", className: "h-10 w-8" },
        { ratio: "1:1", className: "size-9" },
      ].map(({ ratio, className }) => (
        <div key={ratio} className="flex flex-col items-center gap-1">
          <div
            className={`rounded-md border-2 border-brand-cyan/60 bg-brand-cyan/10 ${className}`}
          />
          <span className="text-[10px] text-muted-foreground">{ratio}</span>
        </div>
      ))}
    </div>
  );
}

const stepIcons: LucideIcon[] = [LinkIcon, UserRoundIcon, SparklesIcon, RectangleVerticalIcon];

// "How it works": 4 steps that reveal one after another, then the interactive demo.
export function HowItWorks() {
  const { eyebrow, title, description, steps } = howItWorksContent;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          id="how-it-works-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <div className="relative mt-14">
          {/* Gradient line that draws itself behind the step numbers (desktop only) */}
          <motion.div
            aria-hidden
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "0px 0px -15% 0px" }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-6 right-[12.5%] left-[12.5%] hidden h-px origin-left bg-brand-gradient opacity-60 lg:block"
          />

          <StaggerChildren
            as="ol"
            stagger={0.12}
            className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
          >
            {steps.map((step, index) => {
              const Icon = stepIcons[index] ?? SparklesIcon;
              return (
                <StaggerItem
                  as="li"
                  key={step.title}
                  className="group flex h-full flex-col rounded-2xl glass p-5 transition-[translate] duration-300 hover:-translate-y-1 motion-reduce:transition-none"
                >
                  <div className="flex items-center gap-3 lg:flex-col lg:items-center lg:text-center">
                    {/* The <ol> already tells screen readers the step number */}
                    <span
                      aria-hidden
                      className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-gradient font-heading text-lg font-bold text-primary-foreground shadow-[0_0_24px_-6px_var(--brand-violet)]"
                    >
                      {index + 1}
                    </span>
                    <h3 className="flex items-center gap-2 text-lg font-semibold">
                      <Icon
                        aria-hidden
                        className="size-4 text-brand-cyan transition-transform duration-300 group-hover:scale-125 motion-reduce:transition-none"
                      />
                      {step.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground lg:text-center">
                    {step.description}
                  </p>
                  <div aria-hidden className="mt-auto pt-5">
                    <StepVisual step={index} />
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerChildren>
        </div>

        <DemoCard className="mt-16 sm:mt-20" />
      </div>
    </section>
  );
}
