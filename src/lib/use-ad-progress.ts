"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

// Live progress of one ad project in the browser (Supabase Realtime + Row Level Security:
// members of the workspace only): its ads (main + hook variations), the jobs of every step and
// the render tasks. Starts from the rows the page loaded, then follows every insert and change.
//
//   const { variants, jobs, renders, live } = useAdProgress(projectId, initial);

type Tables = Database["public"]["Tables"];

export type LiveVariant = Pick<
  Tables["ad_variants"]["Row"],
  | "id"
  | "kind"
  | "parent_variant_id"
  | "hook_text"
  | "language"
  | "tier"
  | "formats"
  | "status"
  | "watermarked"
  | "error"
  | "captions"
  | "caption_rerenders"
  | "outputs"
  | "thumbnail_key"
  | "created_at"
>;
/** Only columns users may read (our cost column is hidden from them). */
export type LiveStepJob = Pick<
  Tables["jobs"]["Row"],
  "id" | "step" | "status" | "waiting" | "error" | "created_at" | "started_at"
>;
export type LiveRender = Pick<
  Tables["render_tasks"]["Row"],
  "id" | "ad_variant_id" | "kind" | "format" | "status" | "created_at" | "started_at"
>;

export type AdProgress = { variants: LiveVariant[]; jobs: LiveStepJob[]; renders: LiveRender[] };

const pickVariant = (row: Tables["ad_variants"]["Row"]): LiveVariant => ({
  id: row.id,
  kind: row.kind,
  parent_variant_id: row.parent_variant_id,
  hook_text: row.hook_text,
  language: row.language,
  tier: row.tier,
  formats: row.formats,
  status: row.status,
  watermarked: row.watermarked,
  error: row.error,
  captions: row.captions,
  caption_rerenders: row.caption_rerenders,
  outputs: row.outputs,
  thumbnail_key: row.thumbnail_key,
  created_at: row.created_at,
});
const pickJob = (row: Tables["jobs"]["Row"]): LiveStepJob => ({
  id: row.id,
  step: row.step,
  status: row.status,
  waiting: row.waiting,
  error: row.error,
  created_at: row.created_at,
  started_at: row.started_at,
});
const pickRender = (row: Tables["render_tasks"]["Row"]): LiveRender => ({
  id: row.id,
  ad_variant_id: row.ad_variant_id,
  kind: row.kind,
  format: row.format,
  status: row.status,
  created_at: row.created_at,
  started_at: row.started_at,
});

/** Replaces the row with the same id, or adds it. */
function upsert<T extends { id: string }>(rows: T[], next: T) {
  const at = rows.findIndex((row) => row.id === next.id);
  return at === -1 ? [...rows, next] : rows.map((row, index) => (index === at ? next : row));
}

export function useAdProgress(projectId: string, initial: AdProgress) {
  const [progress, setProgress] = useState(initial);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let channel: RealtimeChannel | null = null;
    let stopped = false;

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
            if (payload.eventType === "DELETE") return;
            const row = pickVariant(payload.new as Tables["ad_variants"]["Row"]);
            setProgress((current) => ({ ...current, variants: upsert(current.variants, row) }));
          },
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "jobs", filter: `ad_project_id=eq.${projectId}` },
          (payload) => {
            if (payload.eventType === "DELETE") return;
            const row = pickJob(payload.new as Tables["jobs"]["Row"]);
            setProgress((current) => ({ ...current, jobs: upsert(current.jobs, row) }));
          },
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "render_tasks",
            filter: `ad_project_id=eq.${projectId}`,
          },
          (payload) => {
            if (payload.eventType === "DELETE") return;
            const row = pickRender(payload.new as Tables["render_tasks"]["Row"]);
            setProgress((current) => ({ ...current, renders: upsert(current.renders, row) }));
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

  return { ...progress, live };
}
