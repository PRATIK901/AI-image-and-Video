import { publicEnv } from "@/lib/env";

/** A full address of a page of the app for an email ("/app/ads/1" → "https://…/app/ads/1"). */
export function emailUrl(path: string): string {
  return new URL(path, publicEnv.NEXT_PUBLIC_APP_URL).toString();
}
