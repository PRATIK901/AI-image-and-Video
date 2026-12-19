import "server-only";

import { adminConfig } from "@config/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";
import { AdminError } from "@/server/admin";

// /admin/reports: "Report this ad" reports from share pages, and what the admin does with
// them (review, resolve, dismiss, turn the public link off). The blocked-content log lives in
// audit_log (moderation.*) and is listed with listAuditLog(). Call only after requireAdmin().

const db = () => createSupabaseAdminClient();

export type ReportStatus = Database["public"]["Enums"]["report_status"];

export const reportFilters = {
  open: { label: "To review", statuses: ["open", "reviewing"] },
  resolved: { label: "Resolved", statuses: ["resolved"] },
  dismissed: { label: "Dismissed", statuses: ["dismissed"] },
  all: { label: "All", statuses: ["open", "reviewing", "resolved", "dismissed"] },
} as const satisfies Record<string, { label: string; statuses: ReportStatus[] }>;

export type ReportFilter = keyof typeof reportFilters;

export const isReportFilter = (value: unknown): value is ReportFilter =>
  typeof value === "string" && value in reportFilters;

/** One page of reports, oldest open first (newest first for the others). */
export async function listReports(filter: ReportFilter, page: number) {
  const size = adminConfig.pageSize;
  const from = page * size;
  const { data, error } = await db()
    .from("reports")
    .select(
      "id, reason, details, status, reporter_email, share_id, content_url, resolution_note, resolved_at, created_at, workspace_id, ad_variant_id, workspaces(name), resolver:profiles!reports_resolved_by_fkey(email)",
    )
    .in("status", [...reportFilters[filter].statuses])
    .order("created_at", { ascending: filter === "open" })
    .range(from, from + size);
  if (error) throw new Error(`Couldn't list reports: ${error.message}`);

  // is the reported link still live?
  const shareIds = [...new Set(data.flatMap((row) => (row.share_id ? [row.share_id] : [])))];
  const { data: live } = shareIds.length
    ? await db().from("ad_projects").select("id, share_id").in("share_id", shareIds)
    : { data: [] };
  const projectOf = new Map((live ?? []).map((project) => [project.share_id, project.id]));
  return {
    rows: data.slice(0, size).map((row) => ({
      ...row,
      liveProjectId: row.share_id ? (projectOf.get(row.share_id) ?? null) : null,
    })),
    hasMore: data.length > size,
  };
}

export type AdminReport = Awaited<ReturnType<typeof listReports>>["rows"][number];

/** Changes a report's status (and the note). Returns the report's workspace. */
export async function updateReport(
  reportId: string,
  actorId: string,
  status: ReportStatus,
  note: string | null,
) {
  const closed = status === "resolved" || status === "dismissed";
  const { data, error } = await db()
    .from("reports")
    .update({
      status,
      resolution_note: note,
      resolved_by: closed ? actorId : null,
      resolved_at: closed ? new Date().toISOString() : null,
    })
    .eq("id", reportId)
    .select("id, workspace_id, status")
    .maybeSingle();
  if (error) throw new Error(`Couldn't save the report: ${error.message}`);
  if (!data) throw new AdminError("This report doesn't exist.");
  return data;
}

/** Turns off the public link a report is about (sharing again makes a new link). */
export async function stopSharingReportedAd(reportId: string) {
  const { data: report } = await db()
    .from("reports")
    .select("id, share_id")
    .eq("id", reportId)
    .maybeSingle();
  if (!report?.share_id) throw new AdminError("This report isn't about a shared link.");
  const { data, error } = await db()
    .from("ad_projects")
    .update({ share_id: null })
    .eq("share_id", report.share_id)
    .select("id, workspace_id");
  if (error) throw new Error(`Couldn't turn the link off: ${error.message}`);
  if (data.length === 0) throw new AdminError("This link is already off.");
  return { shareId: report.share_id, project: data[0]! };
}
