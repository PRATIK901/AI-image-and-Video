// The public address of a stored file: the bucket's public address (R2_PUBLIC_URL) + the key.
// Pure, so the browser can build addresses for live data too: the server passes the base
// (it is public anyway: every shared video address starts with it). Server code uses
// getPublicUrl() in src/lib/r2.ts, which calls this.

export function mediaUrl(base: string, key: string) {
  return `${base.replace(/\/+$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

/** The format → address map of an ad's finished files (ad_variants.outputs). */
export function outputUrls(base: string, outputs: unknown): Record<string, string> {
  if (!outputs || typeof outputs !== "object") return {};
  return Object.fromEntries(
    Object.entries(outputs as Record<string, unknown>).flatMap(([format, key]) =>
      typeof key === "string" && key ? [[format, mediaUrl(base, key)]] : [],
    ),
  );
}
