import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";

// The audit log of the admin panel. Every admin action writes one `admin.*` row with the
// admin as the actor (database functions that already log with the actor — plan payments,
// top-ups, cancellations, job refunds — aren't logged twice). Rows can't be changed or
// deleted (append-only trigger).

export type AdminAction =
  | "admin.credits_changed"
  | "admin.user_suspended"
  | "admin.user_unsuspended"
  | "admin.job_rechecked"
  | "admin.job_stopped"
  | "admin.job_retried"
  | "admin.model_updated"
  | "admin.tier_preset_updated"
  | "admin.report_updated"
  | "admin.share_stopped"
  | "admin.feedback_updated"
  | "admin.contact_message_updated"
  | "admin.invite_created"
  | "admin.invite_updated";

export type AdminLogEntry = {
  actorId: string;
  action: AdminAction;
  workspaceId?: string | null;
  target?: { table: string; id: string };
  details?: Record<string, unknown>;
};

/**
 * Writes the row. Call it right after the change succeeded. Throws when the row can't be
 * saved, so the admin sees that the action wasn't recorded (the change itself is done).
 */
export async function logAdminAction(entry: AdminLogEntry) {
  const { error } = await createSupabaseAdminClient()
    .from("audit_log")
    .insert({
      actor_id: entry.actorId,
      action: entry.action,
      workspace_id: entry.workspaceId ?? null,
      target_table: entry.target?.table ?? null,
      target_id: entry.target?.id ?? null,
      details: (entry.details ?? {}) as { [key: string]: Json },
    });
  if (error) throw new Error(`Done, but the audit log row wasn't saved: ${error.message}`);
}

export const auditKinds = {
  all: { label: "Everything", prefix: null },
  admin: { label: "Admin actions", prefix: "admin." },
  moderation: { label: "Blocked content", prefix: "moderation." },
  credits: { label: "Credits", prefix: "credits." },
} as const;

export type AuditKind = keyof typeof auditKinds;

export const isAuditKind = (value: unknown): value is AuditKind =>
  typeof value === "string" && value in auditKinds;

/** One page of the audit log, newest first (with who did it and which workspace). */
export async function listAuditLog(options: {
  kind: AuditKind;
  page: number;
  pageSize: number;
  workspaceId?: string | null;
  actorId?: string | null;
}) {
  const from = options.page * options.pageSize;
  let query = createSupabaseAdminClient()
    .from("audit_log")
    .select(
      "id, action, target_table, target_id, details, created_at, workspace_id, actor:profiles(email), workspaces(name)",
    )
    .order("created_at", { ascending: false })
    .range(from, from + options.pageSize);
  const prefix = auditKinds[options.kind].prefix;
  if (prefix) query = query.like("action", `${prefix}%`);
  if (options.workspaceId) query = query.eq("workspace_id", options.workspaceId);
  if (options.actorId) query = query.eq("actor_id", options.actorId);
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't read the audit log: ${error.message}`);
  return { rows: data.slice(0, options.pageSize), hasMore: data.length > options.pageSize };
}
