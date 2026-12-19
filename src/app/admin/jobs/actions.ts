"use server";

import { z } from "zod";
import { adminProblem, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { recheckJob, refundJob, retryJob, stopJob } from "@/server/admin-jobs";

// /admin/jobs: fix one job. Admin only: every action checks requireAdmin() first and writes
// the audit log (refunds are logged by the database function, with the admin as the actor).

const jobId = z.uuid();

export async function adminRecheckJob(id: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!jobId.safeParse(id).success) return { error: "Pick a job." };
  try {
    const { job, result } = await recheckJob(id);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.job_rechecked",
      workspaceId: job.workspace_id,
      target: { table: "jobs", id },
      details: { result },
    });
    return {
      ok:
        result === "finished"
          ? "The provider had an answer: the job is finished now."
          : "Still running at the provider. Try again later, or stop it.",
    };
  } catch (error) {
    return adminProblem(error, "recheck job");
  }
}

export async function adminStopJob(id: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!jobId.safeParse(id).success) return { error: "Pick a job." };
  try {
    const { job } = await stopJob(id);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.job_stopped",
      workspaceId: job.workspace_id,
      target: { table: "jobs", id },
    });
    return { ok: "Job stopped. Its credits went back to the workspace." };
  } catch (error) {
    return adminProblem(error, "stop job");
  }
}

export async function adminRetryJob(id: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!jobId.safeParse(id).success) return { error: "Pick a job." };
  try {
    const { job, retried } = await retryJob(id);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.job_retried",
      workspaceId: job.workspace_id,
      target: { table: "jobs", id },
      details: { adVariantId: job.ad_variant_id, steps: retried },
    });
    return { ok: "Retry started: the failed parts of this ad are being made again." };
  } catch (error) {
    return adminProblem(error, "retry job");
  }
}

const refundSchema = z.object({
  jobId,
  note: z.string().trim().min(3, "Say why (the customer sees this note).").max(200),
});

export async function adminRefundJob(input: z.input<typeof refundSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = refundSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  try {
    const { refunded, balance } = await refundJob(parsed.data.jobId, admin.id, parsed.data.note);
    return {
      ok: `${refunded.toLocaleString("en-IN")} credits given back. New balance: ${balance.toLocaleString("en-IN")}.`,
    };
  } catch (error) {
    return adminProblem(error, "refund job");
  }
}
