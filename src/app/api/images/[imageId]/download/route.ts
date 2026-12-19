import { z } from "zod";
import { siteConfig } from "@config/site";
import { withAiMetadata } from "@/lib/ai-metadata";
import { getObject } from "@/lib/r2";
import { studioFileName } from "@/lib/studio";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// GET /api/images/<gallery item id>/download — one image studio file as a download, named
// glow-serum_studio-white_3f9a1c2b.jpg. Images get an "AI-generated" note written into the
// file (PNG text chunk / JPEG comment, src/lib/ai-metadata.ts); videos are streamed as they are.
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
  if (item.kind === "video") {
    return new Response(object.stream, {
      headers: {
        ...headers,
        ...(object.size !== null && { "Content-Length": String(object.size) }),
      },
    });
  }
  const bytes = new Uint8Array(await new Response(object.stream).arrayBuffer());
  const labelled = withAiMetadata(bytes, `AI-generated image, made with ${siteConfig.name}`);
  return new Response(new Blob([new Uint8Array(labelled)]), {
    headers: { ...headers, "Content-Length": String(labelled.byteLength) },
  });
}
