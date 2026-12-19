"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * The workspace's credit balance, live: listens (Supabase Realtime) for new credit_ledger rows
 * and re-reads the balance, so reserving, refunds, top-ups and expiries show at once.
 * `name` keeps two users of this hook on one page on their own channels.
 */
export function useLiveCredits(workspaceId: string, initial: number, name: string): number {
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
        .channel(`credits:${name}:${workspaceId}`)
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
  }, [workspaceId, name]);

  return balance;
}
