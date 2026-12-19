"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

// Keeps the image studio gallery up to date while images and videos are being made: any change
// to the workspace's gallery (Supabase Realtime + Row Level Security) reloads the page's data,
// at most every few seconds. Only listens while something is still being made.

const QUIET_MS = 1_500;

export function GalleryLive({ workspaceId, active }: { workspaceId: string; active: boolean }) {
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
        .channel(`studio:${workspaceId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "studio_images",
            filter: `workspace_id=eq.${workspaceId}`,
          },
          () => {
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
