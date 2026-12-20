import Link from "next/link";
import { adminHref } from "@config/admin";
import { adminDateTime } from "@/lib/admin-format";
import type { Json } from "@/lib/supabase/types";

// A list of audit_log rows (used by /admin/audit and the blocked-content tab of
// /admin/reports): when, what, who, which workspace, the main details, and all of them as JSON.

export type AuditRow = {
  id: number;
  action: string;
  target_table: string | null;
  target_id: string | null;
  details: Json;
  created_at: string;
  workspace_id: string | null;
  actor: { email: string | null } | null;
  workspaces: { name: string } | null;
};

const actionWords: Record<string, string> = {
  "moderation.text_blocked": "Text blocked",
  "moderation.output_blocked": "Picture or video blocked",
  "admin.credits_changed": "Credits changed by an admin",
  "admin.user_suspended": "Person suspended",
  "admin.user_unsuspended": "Suspension lifted",
  "admin.job_rechecked": "Job checked again",
  "admin.job_stopped": "Job stopped (refunded)",
  "admin.job_retried": "Ad retried",
  "admin.job_refunded": "Finished job refunded",
  "admin.model_updated": "Model changed",
  "admin.tier_preset_updated": "Tier preset changed",
  "admin.report_updated": "Report updated",
  "admin.share_stopped": "Public link turned off",
};

/** The details worth reading at a glance (a blocked text's excerpt, a note, a reason…). */
function summary(details: Json): string {
  if (!details || typeof details !== "object" || Array.isArray(details)) return "";
  const parts: string[] = [];
  const add = (value: Json | undefined) => {
    if (typeof value === "string" && value) parts.push(value);
    if (typeof value === "number") parts.push(String(value));
  };
  add(details.surface);
  if (Array.isArray(details.categories)) parts.push(details.categories.join(", "));
  add(details.reason);
  add(details.note);
  add(details.status);
  add(details.slug);
  add(details.email);
  if (typeof details.excerpt === "string") parts.push(`“${details.excerpt.slice(0, 160)}”`);
  return parts.join(" · ");
}

export function AuditList({ rows }: { rows: AuditRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing here yet.</p>;
  }
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
      {rows.map((row) => (
        <li key={row.id} className="space-y-1 px-4 py-3">
          <p className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-medium">{actionWords[row.action] ?? row.action}</span>
            <span className="text-xs text-muted-foreground">{adminDateTime(row.created_at)}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {row.actor?.email ? `by ${row.actor.email}` : "by the system"}
            {row.workspace_id && (
              <>
                {" · "}
                <Link
                  href={adminHref("users", { workspace: row.workspace_id })}
                  className="underline underline-offset-4"
                >
                  {row.workspaces?.name ?? "workspace"}
                </Link>
              </>
            )}
            {row.target_table === "jobs" && row.target_id && (
              <>
                {" · "}
                <Link
                  href={adminHref("jobs", { job: row.target_id })}
                  className="underline underline-offset-4"
                >
                  job
                </Link>
              </>
            )}
            {row.target_table === "profiles" && row.target_id && (
              <>
                {" · "}
                <Link
                  href={adminHref("users", { user: row.target_id })}
                  className="underline underline-offset-4"
                >
                  person
                </Link>
              </>
            )}
          </p>
          {summary(row.details) && <p className="break-words">{summary(row.details)}</p>}
          <details>
            <summary className="cursor-pointer text-xs text-muted-foreground touch:py-3.5">
              All details
            </summary>
            <pre className="mt-1 max-h-60 overflow-auto rounded-lg bg-background p-2 text-xs">
              {JSON.stringify(row.details, null, 2)}
            </pre>
          </details>
        </li>
      ))}
    </ul>
  );
}
