"use server";

import { z } from "zod";
import { adminProblem, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { setContactStatus } from "@/server/contact";

// /admin/messages: mark a contact message answered (or back to "to answer"). Admin only, logged.

const schema = z.object({ id: z.uuid(), status: z.enum(["new", "done"]) });

export async function adminSetContactStatus(input: z.input<typeof schema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Pick a message." };
  const { id, status } = parsed.data;
  try {
    if (!(await setContactStatus(id, status)))
      return { error: "This message doesn't exist any more." };
    await logAdminAction({
      actorId: admin.id,
      action: "admin.contact_message_updated",
      target: { table: "contact_messages", id },
      details: { status },
    });
    return { ok: status === "done" ? "Marked as done." : "Back in the list to answer." };
  } catch (error) {
    return adminProblem(error, "update the message");
  }
}
