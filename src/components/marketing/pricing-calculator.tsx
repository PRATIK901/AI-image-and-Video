"use client";

import { CalculatorIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { pricingContent } from "@config/landing";
import {
  adTiers,
  adsFor,
  billing,
  plans,
  recommendPlan,
  signupHrefForPlan,
  type AdTierId,
} from "@config/pricing";
import { formatPrice, siteConfig } from "@config/site";
import { useCurrency } from "@/components/marketing/pricing-currency";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Button } from "@/components/ui/button";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

const MAX_ADS = 100;
const tierItems = adTiers.map((tier) => ({
  value: tier.id,
  label: `${tier.label} · ${tier.credits.toLocaleString("en-IN")} credits`,
}));
const biggestPlan = plans[plans.length - 1];

// "Which plan do I need?": ads per month × ad quality → cheapest plan that covers it.
export function PricingCalculator() {
  const { currency } = useCurrency();
  const [ads, setAds] = useState(15);
  const [tierId, setTierId] = useState<AdTierId>("standard");
  const copy = pricingContent.calculator;

  const tier = adTiers.find((candidate) => candidate.id === tierId) ?? adTiers[0];
  const creditsNeeded = ads * tier.credits;
  const plan = recommendPlan(creditsNeeded);
  const tierName = tier.label === "Standard" ? "standard" : tier.label;
  // Group digits the way the visitor expects: 1,00,000 (India) or 100,000 (elsewhere).
  const formatNumber = (value: number) =>
    value.toLocaleString(currency === "INR" ? "en-IN" : "en-US");

  return (
    <section aria-labelledby="calculator-title" className="rounded-3xl glass p-5 sm:p-8">
      <h2 id="calculator-title" className="flex items-center gap-2 text-2xl font-bold">
        <CalculatorIcon aria-hidden className="size-6 text-brand-cyan" />
        {copy.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{copy.description}</p>

      <div className="mt-6 space-y-6">
        <div>
          <div className="mb-3 flex items-end justify-between gap-4">
            <span className="text-sm font-medium">{copy.adsLabel}</span>
            <span aria-hidden className="text-brand-gradient font-heading text-3xl font-bold">
              {ads}
            </span>
          </div>
          <Slider
            value={[ads]}
            min={1}
            max={MAX_ADS}
            step={1}
            thumbLabel={copy.adsLabel}
            onValueChange={(value) => setAds(Array.isArray(value) ? (value[0] ?? 1) : value)}
          />
          <div aria-hidden className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>1</span>
            <span>{MAX_ADS}</span>
          </div>
        </div>

        <div>
          <span id="tier-label" className="mb-2 block text-sm font-medium">
            {copy.tierLabel}
          </span>
          <Select
            items={tierItems}
            value={tierId}
            onValueChange={(value) => {
              const next = adTiers.find((candidate) => candidate.id === value);
              if (next) setTierId(next.id);
            }}
          >
            <SelectTrigger className="w-full" aria-labelledby="tier-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tierItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Short summary read out by screen readers when the result changes */}
        <p aria-live="polite" className="sr-only">
          {plan
            ? `${ads} ${tierName} ads need ${creditsNeeded} credits. Recommended plan: ${plan.name}.`
            : copy.tooBig(formatNumber(biggestPlan.credits))}
        </p>
        <div className="rounded-2xl border border-border bg-white/[0.03] p-5">
          <p className="text-sm text-muted-foreground">
            {ads} {tierName} {ads === 1 ? "ad" : "ads"} ={" "}
            <span className="font-semibold text-foreground">
              <AnimatedNumber value={creditsNeeded} /> credits
            </span>{" "}
            a month
          </p>

          {plan ? (
            <>
              <p className="mt-3 text-lg">
                We recommend <span className="text-brand-gradient font-bold">{plan.name}</span> ·{" "}
                <span className="font-semibold">
                  {formatPrice(plan.price[currency], currency)}/{billing.period}
                </span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Includes {formatNumber(plan.credits)} credits — about{" "}
                {adsFor(plan.credits, tier.credits)} {tierName} ads.
              </p>
              <Progress
                value={Math.round((creditsNeeded / plan.credits) * 100)}
                className="mt-4 gap-2"
              >
                <ProgressLabel className="text-xs text-muted-foreground">
                  Share of your monthly credits
                </ProgressLabel>
                <ProgressValue className="text-xs" />
              </Progress>
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href={signupHrefForPlan(plan.id)} />}
                className="mt-5 w-full sm:w-auto"
              >
                Choose {plan.name}
              </Button>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm">{copy.tooBig(formatNumber(biggestPlan.credits))}</p>
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href={siteConfig.links.contact.href} />}
                className="mt-4"
              >
                {copy.contact}
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
