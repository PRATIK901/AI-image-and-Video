import "server-only";

import { notFound } from "next/navigation";
import { serverEnv } from "@/lib/env";
import { getCurrentUser } from "@/server/account";

// Admins are the people signed in with an email listed in ADMIN_EMAILS (comma-separated; when
// it is empty, only ADMIN_EMAIL — the inbox that gets abuse reports). Admin pages (/admin/...)
// call requireAdmin() on the server, inside <Suspense>, and every admin action calls it again;
// everyone else gets a 404, so they don't even learn the page exists.

/** A variable that is missing or broken reads as "not set" here (no admin, not a crash). */
function read<T>(value: () => T): T | undefined {
  try {
    return value();
  } catch {
    return undefined;
  }
}

/** The admins' emails, in lower case. Empty while neither variable is set. */
export function adminEmails(): string[] {
  const list = read(() => serverEnv.ADMIN_EMAILS) ?? [];
  if (list.length > 0) return list;
  const single = read(() => serverEnv.ADMIN_EMAIL);
  return single ? [single.trim().toLowerCase()] : [];
}

/** True when `email` is an admin's (case and spaces don't matter). */
export function isAdminEmail(email: string | null | undefined): boolean {
  const clean = email?.trim().toLowerCase();
  return Boolean(clean) && adminEmails().includes(clean!);
}

/** The signed-in admin, or a 404 for anyone else. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) notFound();
  return user;
}

/** A refusal the admin should read (shown as the action's error). */
export class AdminError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminError";
  }
}

/** What every admin action returns: a message to show, or an error to show. */
export type AdminResult = { ok: string } | { error: string };

/** An admin action's failure in words (refusals as they are, anything else logged). */
export function adminProblem(error: unknown, what: string): { error: string } {
  if (error instanceof AdminError) return { error: error.message };
  console.error(`Admin action failed (${what}):`, error);
  return {
    error:
      error instanceof Error && error.message.startsWith("Done, but")
        ? error.message
        : "That didn't work. Please try again.",
  };
}
