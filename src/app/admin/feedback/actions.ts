"use server";

import { z } from "zod";
import { adminProblem, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { setFeedbackStatus } from "@/server/feedback";

// /admin/feedback: mark feedback done (or back to "to read"). Admin only, logged.

const schema = z.object({ id: z.uuid(), status: z.enum(["new", "done"]) });

export async function adminSetFeedbackStatus(input: z.input<typeof schema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Pick a feedback message." };
  const { id, status } = parsed.data;
  try {
    const feedback = await setFeedbackStatus(id, status);
    if (!feedback) return { error: "This feedback doesn't exist any more." };
    await logAdminAction({
      actorId: admin.id,
      action: "admin.feedback_updated",
      workspaceId: feedback.workspace_id,
      target: { table: "feedback", id },
      details: { status },
    });
    return { ok: status === "done" ? "Marked as done." : "Back in the list to read." };
  } catch (error) {
    return adminProblem(error, "update feedback");
  }
}
