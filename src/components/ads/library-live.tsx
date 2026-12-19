"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

// Keeps the ad library (/app/ads) up to date while ads are being made: any change to the
// workspace's ads (Supabase Realtime + Row Level Security) reloads the page's data, at most
// every few seconds. Only listens while something on the page is still rendering.

const QUIET_MS = 2_000;

export function LibraryLive({ workspaceId, active }: { workspaceId: string; active: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    const supabase = createSupabaseBrowserClient();
    let channel: RealtimeChannel | null = null;
    let timer: number | undefined;
    let stopped = false;

    (async () => {
      await supabase.realtime.setAuth();
      if (stopped) return;
      channel = supabase
        .channel(`ads:${workspaceId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "ad_variants",
            filter: `workspace_id=eq.${workspaceId}`,
          },
          () => {
            // many changes at once (a render finishing) → one reload
            window.clearTimeout(timer);
            timer = window.setTimeout(() => router.refresh(), QUIET_MS);
          },
        )
        .subscribe();
    })();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [active, router, workspaceId]);

  return null;
}
