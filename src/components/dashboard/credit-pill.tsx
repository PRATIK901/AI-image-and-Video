"use client";

import { CoinsIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { appHref } from "@config/app";
import { useLiveCredits } from "@/lib/use-live-credits";

const format = (credits: number) => credits.toLocaleString("en-IN");

/** Credit balance in the top bar, updated live (useLiveCredits). Opens billing. */
export function CreditPill({ workspaceId, initial }: { workspaceId: string; initial: number }) {
  const balance = useLiveCredits(workspaceId, initial, "pill");

  return (
    <Link
      href={appHref("billing")}
      aria-label={`${format(balance)} credits. Open billing and credits`}
      className="inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-full glass px-3 text-sm font-semibold tabular-nums outline-none hover:bg-white/5 focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      <CoinsIcon aria-hidden className="size-4 text-brand-cyan" />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={balance}
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -12, opacity: 0 }}
          transition={{ duration: 0.25 }}
          aria-hidden
        >
          {format(balance)}
        </motion.span>
      </AnimatePresence>
      <span aria-hidden className="hidden font-normal text-muted-foreground sm:inline">
        credits
      </span>
    </Link>
  );
}
