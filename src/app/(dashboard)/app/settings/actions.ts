"use server";

import { z } from "zod";
import { emailPreferencesContent } from "@config/emails";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/account";

// Email preferences in /app/settings. Saved with the user's own Supabase client: Row Level
// Security lets people change only their own row.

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
