"use server";

import { z } from "zod";
import { accountDataContent } from "@config/account";
import { emailPreferencesContent } from "@config/emails";
import { siteConfig } from "@config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/account";
import { AccountDeletionError, deleteAccount } from "@/server/account-deletion";
import { isAdminEmail } from "@/server/admin";

// /app/settings: email preferences (saved with the user's own Supabase client: Row Level
// Security lets people change only their own row) and "Delete account".

const preferencesSchema = z.object({
  ad_updates: z.boolean(),
  credit_alerts: z.boolean(),
  monthly_summary: z.boolean(),
});

export type EmailPreferencesInput = z.input<typeof preferencesSchema>;

export async function saveEmailPreferences(
  input: EmailPreferencesInput,
): Promise<{ ok: string } | { error: string }> {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return { error: "Please choose on or off for each email." };
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again." };

  const supabase = await createSupabaseServerClient();
  // update first; the first save adds the row (people may change only these columns)
  const { data: updated, error } = await supabase
    .from("email_preferences")
    .update(parsed.data)
    .eq("user_id", user.id)
    .select("user_id");
  if (!error && updated.length === 0) {
    const { error: insertError } = await supabase
      .from("email_preferences")
      .insert({ user_id: user.id, ...parsed.data });
    if (insertError) return problem(insertError.message);
  } else if (error) {
    return problem(error.message);
  }
  return { ok: emailPreferencesContent.saved };
}

function problem(message: string) {
  console.error("Saving email preferences failed:", message);
  return { error: "Couldn't save your email preferences. Please try again." };
}

/**
 * "Delete account": the person types their email to confirm. Deletes everything
 * (src/server/account-deletion.ts), signs them out and opens the "account deleted" page.
 */
export async function deleteMyAccount(input: {
  confirmEmail: string;
}): Promise<{ href: string } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again." };
  const typed = typeof input?.confirmEmail === "string" ? input.confirmEmail : "";
  // exactly this account's address (case aside)
  if (!typed.trim() || typed.trim().toLowerCase() !== user.email.trim().toLowerCase()) {
    return { error: accountDataContent.delete.confirmMismatch };
  }
  // an admin deleting themselves would lock everyone out of /admin until the env changes
  if (isAdminEmail(user.email)) {
    return {
      error: "Admins can't delete their own account. Take your email out of ADMIN_EMAILS first.",
    };
  }

  try {
    await deleteAccount(user.id);
  } catch (error) {
    if (error instanceof AccountDeletionError) return { error: error.message };
    console.error("Account deletion failed:", error);
    return { error: "Couldn't delete your account. Please try again, or email us." };
  }
  // the sign-in is gone: clear this browser's session cookies too
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  return { href: siteConfig.auth.deleted.href };
}
