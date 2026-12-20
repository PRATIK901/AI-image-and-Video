"use client";

import { CoinsIcon } from "lucide-react";
import Link from "next/link";
import { appHref } from "@config/app";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { useLiveCredits } from "@/lib/use-live-credits";

const format = (credits: number) => credits.toLocaleString("en-IN");

/** Credit balance in the top bar, updated live (useLiveCredits). Opens billing. */
export function CreditPill({ workspaceId, initial }: { workspaceId: string; initial: number }) {
  const balance = useLiveCredits(workspaceId, initial, "pill");

  return (
    <Link
      href={appHref("billing")}
      aria-label={`${format(balance)} credits. Open billing and credits`}
      className="group inline-flex h-9 items-center gap-1.5 rounded-full glass px-3 text-sm font-semibold transition-colors outline-none hover:bg-white/5 focus-visible:ring-3 focus-visible:ring-ring/60 touch:h-11"
    >
      <CoinsIcon
        aria-hidden
        className="size-4 text-brand-cyan transition-transform duration-300 group-hover:rotate-12 motion-reduce:transform-none motion-reduce:transition-none"
      />
      <AnimatedNumber value={balance} />
      <span aria-hidden className="hidden font-normal text-muted-foreground sm:inline">
        credits
      </span>
    </Link>
  );
}
