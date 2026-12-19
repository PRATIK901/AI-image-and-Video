import { getSignedUploadUrl, getPublicUrl } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { newUploadKey, uploadRequestSchema, type UploadTicket } from "@/lib/uploads";
import { slowDown } from "@/server/rate-limit";

// POST /api/uploads — step 1 of a browser upload (used by <Uploader>).
// Body: { workspaceId, kind: "productPhoto" | "logo" | "creative", contentType, size }.
// Checks the user is signed in, belongs to the workspace and the file is allowed, then
// answers with a 5-minute signed URL (at most `rateLimits.upload` per hour, config/limits.ts). The browser PUTs the file straight to R2 (step 2), and
// the server action that saves the key checks the stored file again (step 3).

const json = (body: object, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return json({ error: "Please sign in again." }, 401);

  const body = await request.json().catch(() => null);
  const parsed = uploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? "Invalid upload." }, 400);
  }
  const { workspaceId, kind, contentType, size } = parsed.data;

  // Runs as the user: true only if they are a member of this workspace.
  const { data: isMember, error } = await supabase.rpc("is_workspace_member", { ws: workspaceId });
  if (error) return json({ error: "Couldn't check your workspace. Please try again." }, 500);
  if (!isMember) return json({ error: "You don't have access to this workspace." }, 403);

  const busy = await slowDown("upload", { userId: auth.claims.sub, workspaceId });
  if (busy) {
    return json({ error: busy.message }, 429, { "Retry-After": String(busy.retryAfterSeconds) });
  }

  try {
    const key = newUploadKey(workspaceId, kind, contentType);
    const signed = await getSignedUploadUrl({ key, contentType, size });
    const ticket: UploadTicket = {
      key,
      uploadUrl: signed.url,
      headers: signed.headers,
      publicUrl: getPublicUrl(key),
      expiresAt: signed.expiresAt,
    };
    return json(ticket);
  } catch (cause) {
    // Usually missing R2 settings in .env.local: the message names the variable (server log).
    console.error("Upload URL failed:", cause);
    return json({ error: "File storage isn't available right now. Please try again later." }, 503);
  }
}
