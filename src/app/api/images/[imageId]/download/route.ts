import { z } from "zod";
import { siteConfig } from "@config/site";
import { withAiMetadata } from "@/lib/ai-metadata";
import { getObject } from "@/lib/r2";
import { studioFileName } from "@/lib/studio";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { track } from "@/server/analytics";

// GET /api/images/<gallery item id>/download — one image studio file as a download, named
// glow-serum_studio-white_3f9a1c2b.jpg. Every file gets an "AI-generated" note written into it
// (PNG text chunk / JPEG comment / MP4 comment, src/lib/ai-metadata.ts).
// Reads run as the signed-in user: Row Level Security only shows their own workspaces' items.

export const maxDuration = 120;

const problem = (message: string, status: number) =>
  Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(
  _request: Request,
  context: RouteContext<"/api/images/[imageId]/download">,
) {
  const { imageId } = await context.params;
  if (!z.uuid().safeParse(imageId).success) return problem("This file doesn't exist.", 404);

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return problem("Please sign in again.", 401);

  const { data: item } = await supabase
    .from("studio_images")
    .select(
      "id, kind, preset, aspect, status, storage_key, content_type, width, height, duration_seconds, products(name)",
    )
    .eq("id", imageId)
    .maybeSingle();
  if (!item || item.status !== "ready" || !item.storage_key) {
    return problem("This file isn't ready to download.", 404);
  }

  const name = studioFileName({ ...item, productName: item.products?.name });
  const headers = {
    "Content-Type": item.content_type ?? "application/octet-stream",
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "private, no-store",
  };
  const object = await getObject(item.storage_key);
  const bytes = new Uint8Array(await new Response(object.stream).arrayBuffer());
  const what = item.kind === "video" ? "video" : "image";
  const labelled = withAiMetadata(bytes, `AI-generated ${what}, made with ${siteConfig.name}`);
  await track({
    event: "download",
    userId: auth.claims.sub,
    properties: { kind: "image", format: item.aspect },
  });
  return new Response(new Blob([new Uint8Array(labelled)]), {
    headers: { ...headers, "Content-Length": String(labelled.byteLength) },
  });
}
