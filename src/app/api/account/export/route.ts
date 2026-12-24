import { exportFileName } from "@config/account";
import { getObjectStream } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { zipStream } from "@/lib/zip-stream";
import { collectAccountExport } from "@/server/account-export";
import { slowDown } from "@/server/rate-limit";

// GET /api/account/export — "Download my data" in /app/settings. A ZIP of the signed-in
// person's files (finished ads, product photos, logos, studio images), streamed from R2 while it
// downloads, and account.json (their details, scripts, credit history) at the end: it also lists
// any file that couldn't be read. Only ever the person's own data (id from their session).

// an account with many ads takes a while to send
export const maxDuration = 300;

const problem = (message: string, status: number, headers: Record<string, string> = {}) =>
  Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return problem("Please sign in again.", 401);
  const userId = auth.claims.sub;

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (membership) {
    const busy = await slowDown("export", { userId, workspaceId: membership.workspace_id });
    if (busy) return problem(busy.message, 429, { "Retry-After": String(busy.retryAfterSeconds) });
  }

  let account;
  try {
    account = await collectAccountExport(userId);
  } catch (error) {
    console.error("Data export failed:", error);
    return problem("Couldn't collect your data. Please try again.", 500);
  }
  const { data, files, brand } = account;
  const missing: string[] = [];
  const exportedAt = new Date();

  const zip = zipStream([
    ...files.map((file) => ({
      name: file.name,
      open: async () => {
        try {
          return await getObjectStream(file.key);
        } catch {
          missing.push(file.name);
          return new TextEncoder().encode("This file couldn't be read when you downloaded.\n");
        }
      },
    })),
    {
      name: "account.json",
      // last, so it can list the files that couldn't be read
      open: async () =>
        new TextEncoder().encode(
          JSON.stringify(
            { exportedAt: exportedAt.toISOString(), ...data, filesNotRead: missing },
            null,
            2,
          ),
        ),
    },
  ]);
  return new Response(zip, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${exportFileName(brand, exportedAt.toISOString().slice(0, 10))}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
