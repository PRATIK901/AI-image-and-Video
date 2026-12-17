"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { CoinsIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { appHref } from "@config/app";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const format = (credits: number) => credits.toLocaleString("en-IN");

/**
 * Credit balance that updates live: listens (Supabase Realtime) for new credit_ledger rows of
 * this workspace and re-reads the balance, so reserving, refunds and top-ups show instantly.
 */
export function CreditPill({ workspaceId, initial }: { workspaceId: string; initial: number }) {
  const [balance, setBalance] = useState(initial);

  // A new server render (e.g. after switching workspace) brings a new starting value.
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setBalance(initial);
  }

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let channel: RealtimeChannel | null = null;
    let stopped = false;

    const reload = async () => {
      const { data } = await supabase
        .from("workspace_credit_balance")
        .select("balance")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (!stopped && data?.balance != null) setBalance(data.balance);
    };

    const listen = async () => {
      // Load the user's login token into Realtime first. Without it the channel joins as an
      // anonymous visitor and Row Level Security sends no rows.
      await supabase.realtime.setAuth();
      if (stopped) return;
      channel = supabase
        .channel(`credits:${workspaceId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "credit_ledger",
            filter: `workspace_id=eq.${workspaceId}`,
          },
          () => void reload(),
        )
        .subscribe((status) => {
          // Catch anything that changed while the connection was being set up.
          if (status === "SUBSCRIBED") void reload();
        });
    };
    void listen();

    return () => {
      stopped = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [workspaceId]);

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
