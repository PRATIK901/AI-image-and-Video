"use client";

import { CoinsIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { appHref } from "@config/app";
import { lowCreditThreshold } from "@config/billing";
import { creditCosts } from "@config/pricing";
import { Button } from "@/components/ui/button";
import { useLiveCredits } from "@/lib/use-live-credits";

/**
 * "Running low on credits" under the top bar while the balance is below
 * `lowCreditThreshold` (config/billing.ts). Updates live; "×" hides it until the next reload.
 */
export function LowCreditBanner({
  workspaceId,
  initial,
}: {
  workspaceId: string;
  initial: number;
}) {
  const balance = useLiveCredits(workspaceId, initial, "banner");
  const [hidden, setHidden] = useState(false);
  if (hidden || balance >= lowCreditThreshold) return null;

  const text =
    balance <= 0
      ? "You're out of credits."
      : `Only ${balance.toLocaleString("en-IN")} credits left — not enough for a standard ad (${creditCosts.standardAd.credits}).`;

  return (
    <div
      role="status"
      className="mx-4 mt-3 flex items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm sm:mx-6"
    >
      <CoinsIcon aria-hidden className="size-4 shrink-0 text-warning" />
      <p className="min-w-0 flex-1">
        {text}{" "}
        <Link href={appHref("billing")} className="font-medium underline underline-offset-4">
          Get more credits
        </Link>
      </p>
      <Button
        variant="ghost"
        size="icon-xs"
        className="shrink-0 touch:-my-2 touch:-mr-2"
        aria-label="Hide this message"
        onClick={() => setHidden(true)}
      >
        <XIcon aria-hidden />
      </Button>
    </div>
  );
}
