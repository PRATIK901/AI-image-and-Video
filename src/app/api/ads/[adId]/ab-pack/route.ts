import { z } from "zod";
import { packCsv, packCsvName, packFiles, packName, type PackVariant } from "@/lib/ab-pack";
import { getObjectStream } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { zipStream } from "@/lib/zip-stream";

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

  const [{ data: project }, { data: variants }] = await Promise.all([
    supabase.from("ad_projects").select("id, name, product_id").eq("id", adId).maybeSingle(),
    supabase
      .from("ad_variants")
      .select("kind, hook_text, language, outputs, duration_seconds, status, created_at")
      .eq("project_id", adId)
      .order("created_at"),
  ]);
  if (!project) return problem("This ad doesn't exist.", 404);
  const { data: product } = project.product_id
    ? await supabase.from("products").select("name").eq("id", project.product_id).maybeSingle()
    : { data: null };
  const name = product?.name ?? project.name;

  // hook numbers follow the page: main ad first, then the variations in the order made
  const ordered = (variants ?? []).sort(
    (a, b) => Number(b.kind === "original") - Number(a.kind === "original"),
  );
  const ready: PackVariant[] = ordered.flatMap((variant, index) =>
    variant.status === "ready"
      ? [
          {
            hookNumber: index + 1,
            hookText: variant.hook_text ?? "",
            language: variant.language,
            durationSeconds: variant.duration_seconds,
            outputs: (variant.outputs ?? {}) as Record<string, string>,
          },
        ]
      : [],
  );
  const files = packFiles(name, ready);
  if (files.length === 0) return problem("No finished videos to download yet.", 409);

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
