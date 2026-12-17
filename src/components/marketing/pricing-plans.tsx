"use client";

import { CheckIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { pricingContent } from "@config/landing";
import {
  adTiers,
  adsFor,
  billing,
  planFeatures,
  plans,
  pricePerStandardAd,
  signupHrefForPlan,
  type Plan,
} from "@config/pricing";
import { formatPrice, type Currency } from "@config/site";
import { CurrencyToggle, useCurrency } from "@/components/marketing/pricing-currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const [, hdTier, premiumTier] = adTiers;

// Currency switch + the (disabled) yearly billing switch.
export function PlanControls() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8">
      <CurrencyToggle label={pricingContent.currencyLabel} />
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium">Monthly</span>
        <Switch checked={billing.yearlyAvailable} disabled aria-label={pricingContent.yearly} />
        <span aria-hidden className="text-muted-foreground">
          {pricingContent.yearly}
        </span>
      </div>
    </div>
  );
}

function PlanCard({ plan, currency }: { plan: Plan; currency: Currency }) {
  const perAd = pricePerStandardAd(plan, currency);
  return (
    <div
      className={cn(
        "relative h-full rounded-3xl",
        // The popular plan gets a 1px gradient border and a glow.
        plan.popular ? "bg-brand-gradient p-px glow-brand" : "glass",
      )}
    >
      {plan.popular && (
        <Badge variant="premium" className="absolute -top-3 left-1/2 -translate-x-1/2 px-3">
          Most popular
        </Badge>
      )}
      <div
        className={cn(
          "flex h-full flex-col p-6 sm:p-7",
          plan.popular && "rounded-[calc(1.5rem-1px)] bg-surface",
        )}
      >
        <h3 className="text-xl font-bold">{plan.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>

        <p className="mt-6 flex items-baseline gap-1">
          {/* Re-animates when the currency changes */}
          <motion.span
            key={currency}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="font-heading text-4xl font-bold tracking-tight sm:text-5xl"
          >
            {formatPrice(plan.price[currency], currency)}
          </motion.span>
          <span className="text-muted-foreground">/{billing.period}</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {plan.credits.toLocaleString("en-IN")} credits every month
        </p>

        <div className="mt-5 rounded-2xl border border-border bg-white/[0.03] p-4">
          <p className="font-semibold">
            About <span className="text-brand-gradient">{adsFor(plan.credits)}</span> standard ads
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            or {adsFor(plan.credits, hdTier.credits)} HD ·{" "}
            {adsFor(plan.credits, premiumTier.credits)} Premium · ≈{" "}
            {formatPrice(perAd, currency, currency === "USD" ? 1 : 0)} per standard ad
          </p>
        </div>

        <Button
          size="lg"
          variant={plan.popular ? "default" : "outline"}
          nativeButton={false}
          render={<Link href={signupHrefForPlan(plan.id)} />}
          className="mt-6 w-full"
        >
          Choose {plan.name}
        </Button>

        <ul className="mt-6 space-y-2.5 text-sm">
          {planFeatures.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5">
              <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-cyan" />
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// Starter / Growth / Agency cards in the chosen currency.
export function PlanCards() {
  const { currency } = useCurrency();
  return (
    <div>
      <ul className="grid gap-6 pt-3 md:grid-cols-3 md:gap-5 lg:gap-6">
        {plans.map((plan) => (
          <li key={plan.id}>
            <PlanCard plan={plan} currency={currency} />
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-xs text-muted-foreground">{pricingContent.priceNote}</p>
    </div>
  );
}
