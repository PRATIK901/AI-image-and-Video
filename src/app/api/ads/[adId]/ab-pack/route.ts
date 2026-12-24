import { z } from "zod";
import { packCsv, packCsvName, packName } from "@/lib/ab-pack";
import { getObjectStream } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { zipStream } from "@/lib/zip-stream";
import { loadAdFiles } from "@/server/ad-files";
import { track } from "@/server/analytics";

// GET /api/ads/<ad project id>/ab-pack — "Download A/B pack" on /app/ads/<id>.
// A ZIP of every finished ad of the project in every format (glow-serum_hook1_9x16.mp4, …)
// plus a CSV with each file's hook text, streamed straight from R2 while it downloads.
// Reads run as the signed-in user: Row Level Security only shows ads of their own workspaces.

// a big pack (10 ads × 3 formats) takes a while to send on a slow connection
export const maxDuration = 300;

const problem = (message: string, status: number) =>
  Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(_request: Request, context: RouteContext<"/api/ads/[adId]/ab-pack">) {
  const { adId } = await context.params;
  if (!z.uuid().safeParse(adId).success) return problem("This ad doesn't exist.", 404);

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return problem("Please sign in again.", 401);

  const ad = await loadAdFiles(adId);
  if (!ad) return problem("This ad doesn't exist.", 404);
  const { name, files } = ad;
  if (files.length === 0) return problem("No finished videos to download yet.", 409);

  await track({
    event: "download",
    userId: auth.claims.sub,
    properties: { kind: "ab_pack", format: null },
  });
  const zip = zipStream([
    ...files.map((file) => ({ name: file.name, open: () => getObjectStream(file.key) })),
    {
      name: packCsvName(name),
      open: async () => new TextEncoder().encode(packCsv(name, files)),
    },
  ]);
  return new Response(zip, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${packName(name)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
