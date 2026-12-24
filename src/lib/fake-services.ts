import "server-only";

import { serverEnv } from "./env.ts";

// End-to-end tests only (e2e/, see DOCUMENTATION.md "Automated tests"). When
// E2E_FAKE_SERVICES_URL is set, every call to an outside service is sent to the fake server
// in e2e/fake-services.ts instead: https://queue.fal.run/fal-ai/x → <fake>/queue.fal.run/fal-ai/x.
// The code that calls a service doesn't change, so the tests run the real paths (signatures,
// webhooks, credits). Not set (always, outside the tests) = nothing changes. Refused on Vercel
// (src/lib/env.ts).

/** The fake server's address, or null (the normal case). */
export function fakeServicesUrl(): string | null {
  return serverEnv.E2E_FAKE_SERVICES_URL ?? null;
}

/** `url` as it should be called: unchanged, or the same address on the fake server. */
export function throughFakeServices(url: string): string {
  const fake = fakeServicesUrl();
  if (!fake) return url;
  const parsed = new URL(url);
  return `${fake}/${parsed.host}${parsed.pathname}${parsed.search}`;
}
