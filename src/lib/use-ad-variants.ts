"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

// Live status of the ads (main ad + hook variations) of one ad project in the browser
// (Supabase Realtime + Row Level Security: members of the workspace only). Starts from the
// rows the page loaded, then follows every insert and change.
//
//   const variants = useAdVariants(projectId, initialVariants);

type Row = Database["public"]["Tables"]["ad_variants"]["Row"];

export type LiveVariant = Pick<
  Row,
  "id" | "kind" | "hook_text" | "language" | "tier" | "formats" | "status" | "watermarked" | "error"
>;

const pick = (row: Row): LiveVariant => ({
  id: row.id,
  kind: row.kind,
  hook_text: row.hook_text,
  language: row.language,
  tier: row.tier,
  formats: row.formats,
  status: row.status,
  watermarked: row.watermarked,
  error: row.error,
});

export function useAdVariants(projectId: string, initial: LiveVariant[]) {
  const [variants, setVariants] = useState(initial);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let channel: RealtimeChannel | null = null;
    let stopped = false;

    const upsert = (row: Row) =>
      setVariants((current) => {
        const next = pick(row);
        const at = current.findIndex((item) => item.id === next.id);
        if (at === -1) return [...current, next];
        return current.map((item, index) => (index === at ? next : item));
      });

    const listen = async () => {
      // Without this the channel joins as a visitor and Row Level Security hides every row.
      await supabase.realtime.setAuth();
      if (stopped) return;
      channel = supabase
        .channel(`ad:${projectId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "ad_variants",
            filter: `project_id=eq.${projectId}`,
          },
          (payload) => {
            if (payload.eventType !== "DELETE") upsert(payload.new as Row);
          },
        )
        .subscribe((status) => setLive(status === "SUBSCRIBED"));
    };
    void listen();

    return () => {
      stopped = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [projectId]);

  return { variants, live };
}
