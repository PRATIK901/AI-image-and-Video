import "server-only";

import { notFound } from "next/navigation";
import { serverEnv } from "@/lib/env";
import { getCurrentUser } from "@/server/account";

// The admin is the person signed in with ADMIN_EMAIL (the same inbox that gets abuse reports).
// Admin pages (/admin/...) call requireAdmin() on the server, inside <Suspense>; everyone else
// gets a 404, so they don't even learn the page exists.

/** True when `email` is the admin's (case doesn't matter). False while ADMIN_EMAIL is empty. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  let admin: string;
  try {
    admin = serverEnv.ADMIN_EMAIL;
  } catch {
    return false;
  }
  return email.trim().toLowerCase() === admin.trim().toLowerCase();
}

/** The signed-in admin, or a 404 for anyone else. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) notFound();
  return user;
}
