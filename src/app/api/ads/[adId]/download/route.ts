import { z } from "zod";
import { adFormats } from "@config/ad-style";
import { getObject } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadAdFiles } from "@/server/ad-files";
import { track } from "@/server/analytics";

// GET /api/ads/<ad project id>/download?variant=<ad id>&format=9:16 — one finished video as a
// download, named like the A/B pack (glow-serum_hook2_9x16.mp4). Streamed from R2 (a plain
// link to the file can't set the download name: it is on another domain).
// Reads run as the signed-in user: Row Level Security only shows ads of their own workspaces.

export const maxDuration = 120;

const problem = (message: string, status: number) =>
  Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

const querySchema = z.object({
  variant: z.uuid(),
  format: z.enum(adFormats.map((format) => format.id) as [string, ...string[]]),
});

export async function GET(request: Request, context: RouteContext<"/api/ads/[adId]/download">) {
  const { adId } = await context.params;
  const url = new URL(request.url);
  const query = querySchema.safeParse({
    variant: url.searchParams.get("variant"),
    format: url.searchParams.get("format"),
  });
  if (!z.uuid().safeParse(adId).success || !query.success) {
    return problem("This video doesn't exist.", 404);
  }

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return problem("Please sign in again.", 401);

  const ad = await loadAdFiles(adId);
  const file = ad?.files.find(
    (item) => item.variantId === query.data.variant && item.format === query.data.format,
  );
  if (!file) return problem("This video isn't ready to download.", 404);

  const object = await getObject(file.key);
  await track({
    event: "download",
    userId: auth.claims.sub,
    properties: { kind: "video", format: query.data.format },
  });
  return new Response(object.stream, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": `attachment; filename="${file.name}"`,
      ...(object.size !== null && { "Content-Length": String(object.size) }),
      "Cache-Control": "private, no-store",
    },
  });
}
