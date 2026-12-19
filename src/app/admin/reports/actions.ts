"use server";

import { z } from "zod";
import { adminProblem, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { stopSharingReportedAd, updateReport } from "@/server/admin-reports";

// /admin/reports: act on a report. Admin only: every action checks requireAdmin() first and
// writes the audit log.

const reportSchema = z.object({
  reportId: z.uuid(),
  status: z.enum(["open", "reviewing", "resolved", "dismissed"]),
  note: z
    .string()
    .trim()
    .max(1000)
    .transform((value) => value || null),
});

const statusWords = {
  open: "back in the queue",
  reviewing: "marked as being reviewed",
  resolved: "resolved",
  dismissed: "dismissed",
} as const;

export async function adminUpdateReport(input: z.input<typeof reportSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { reportId, status, note } = parsed.data;
  if ((status === "resolved" || status === "dismissed") && !note) {
    return { error: "Write a short note on what you decided." };
  }
  try {
    const report = await updateReport(reportId, admin.id, status, note);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.report_updated",
      workspaceId: report.workspace_id,
      target: { table: "reports", id: reportId },
      details: { status, note },
    });
    return { ok: `Report ${statusWords[status]}.` };
  } catch (error) {
    return adminProblem(error, "update report");
  }
}

export async function adminStopSharing(reportId: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!z.uuid().safeParse(reportId).success) return { error: "Pick a report." };
  try {
    const { shareId, project } = await stopSharingReportedAd(reportId);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.share_stopped",
      workspaceId: project.workspace_id,
      target: { table: "ad_projects", id: project.id },
      details: { reportId, shareId },
    });
    return { ok: "The public link is off: it now shows “not found”." };
  } catch (error) {
    return adminProblem(error, "stop sharing");
  }
}
