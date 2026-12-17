import { ArrowRightIcon, GiftIcon } from "lucide-react";
import Link from "next/link";
import { pricingContent } from "@config/landing";
import { siteConfig } from "@config/site";
import { Button } from "@/components/ui/button";

// "Try it free" banner: trial details come from freeTrial in config/pricing.ts.
export function FreeTrialCallout() {
  const { title, description, button } = pricingContent.trial;
  return (
    <div className="relative isolate flex flex-col items-start gap-5 overflow-hidden rounded-3xl glass p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div
        aria-hidden
        className="absolute -top-20 -left-20 -z-10 size-60 rounded-full bg-brand-gradient opacity-20 blur-3xl"
      />
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-primary-foreground">
          <GiftIcon aria-hidden className="size-6" />
        </span>
        <div>
          <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>
        </div>
      </div>
      <Button
        size="lg"
        variant="glow"
        nativeButton={false}
        render={<Link href={siteConfig.auth.signup.href} />}
        className="w-full shrink-0 sm:w-auto"
      >
        {button}
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
    </div>
  );
}
