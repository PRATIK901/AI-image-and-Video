"use client";

import { createContext, useContext, useState } from "react";
import type { Currency } from "@config/site";
import { cn } from "@/lib/utils";

type CurrencyState = { currency: Currency; setCurrency: (currency: Currency) => void };

const CurrencyContext = createContext<CurrencyState | null>(null);

// Shares the chosen currency between the plan cards and the calculator.
// `initialCurrency` comes from the visitor's country (see VisitorCurrency).
export function CurrencyProvider({
  initialCurrency,
  children,
}: {
  initialCurrency: Currency;
  children: React.ReactNode;
}) {
  const [currency, setCurrency] = useState(initialCurrency);
  return <CurrencyContext value={{ currency, setCurrency }}>{children}</CurrencyContext>;
}

export function useCurrency(): CurrencyState {
  const state = useContext(CurrencyContext);
  if (!state) throw new Error("useCurrency must be used inside <CurrencyProvider>");
  return state;
}

const options: { value: Currency; label: string }[] = [
  { value: "INR", label: "₹ INR" },
  { value: "USD", label: "$ USD" },
];

// ₹ INR / $ USD switch.
export function CurrencyToggle({ label }: { label: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-full bg-white/[0.04] p-1 ring-1 ring-border"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={currency === option.value}
          onClick={() => setCurrency(option.value)}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none touch:min-h-11",
            currency === option.value
              ? "bg-brand-gradient text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
