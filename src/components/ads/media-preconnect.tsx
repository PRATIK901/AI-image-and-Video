import { preconnect } from "react-dom";
import { mediaBaseOrNull } from "@/lib/r2";

// Opens the connection to our file storage (R2_PUBLIC_URL) while the page is still loading,
// so the first video or poster starts sooner. Only in layouts / pages that show stored files
// (app, admin, share page): on other pages an unused connection would only cost time.
// Pictures go through next/image (same site), videos and video posters come from R2 directly.
export function MediaPreconnect() {
  const base = mediaBaseOrNull();
  if (base) preconnect(new URL(base).origin);
  return null;
}
