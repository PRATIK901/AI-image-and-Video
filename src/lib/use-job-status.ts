"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database, Json } from "@/lib/supabase/types";

// Live status of one job in the browser (Supabase Realtime + Row Level Security: members of the
// job's workspace only). Reads the job once, then updates on every change.
//
//   const { job, isDone } = useJobStatus(jobId);
//   job?.status → "queued" | "running" | "succeeded" | "failed"
//   job?.output → { files: [{ key, url, contentType, size }], result } when succeeded

export type LiveJob = {
  id: string;
  kind: Database["public"]["Enums"]["job_kind"];
  status: Database["public"]["Enums"]["job_status"];
  output: Json | null;
  error: string | null;
  creditsReserved: number;
  startedAt: string | null;
  finishedAt: string | null;
};

// Only columns users may read (our cost column is hidden from them).
const COLUMNS = "id, kind, status, output, error, credits_reserved, started_at, finished_at";

type Row = Pick<
  Database["public"]["Tables"]["jobs"]["Row"],
  "id" | "kind" | "status" | "output" | "error" | "credits_reserved" | "started_at" | "finished_at"
>;

const toLiveJob = (row: Row): LiveJob => ({
  id: row.id,
  kind: row.kind,
  status: row.status,
  output: row.output,
  error: row.error,
  creditsReserved: row.credits_reserved,
  startedAt: row.started_at,
  finishedAt: row.finished_at,
});

export function useJobStatus(jobId: string | null) {
  const [job, setJob] = useState<LiveJob | null>(null);
  const [error, setError] = useState<string | null>(null);

  // A different job: forget the old one (set during render, the React way).
  const [shownId, setShownId] = useState(jobId);
  if (jobId !== shownId) {
    setShownId(jobId);
    setJob(null);
    setError(null);
  }

  useEffect(() => {
    if (!jobId) return;
    const supabase = createSupabaseBrowserClient();
    let channel: RealtimeChannel | null = null;
    let stopped = false;

    const load = async () => {
      const { data, error: loadError } = await supabase
        .from("jobs")
        .select(COLUMNS)
        .eq("id", jobId)
        .maybeSingle();
      if (stopped) return;
      if (loadError || !data) setError("This job couldn't be found.");
      else setJob(toLiveJob(data));
    };

    const listen = async () => {
      // Without this the channel joins as a visitor and Row Level Security hides every job.
      await supabase.realtime.setAuth();
      if (stopped) return;
      channel = supabase
        .channel(`job:${jobId}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "jobs", filter: `id=eq.${jobId}` },
          (payload) => setJob(toLiveJob(payload.new as Row)),
        )
        // Read the job once we're listening, so no change can slip between the two.
        .subscribe((status) => {
          if (status === "SUBSCRIBED") void load();
          if (status === "CHANNEL_ERROR") setError("Live updates aren't available right now.");
        });
    };
    void listen();

    return () => {
      stopped = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [jobId]);

  const isDone = job?.status === "succeeded" || job?.status === "failed";
  return { job, isDone, error };
}
