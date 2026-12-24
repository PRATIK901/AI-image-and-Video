import * as Sentry from "@sentry/nextjs";

// Runs once when the server starts (Next.js file convention). Starts Sentry on the server. No
// route uses the Edge runtime (proxy.ts runs on Node.js in Next.js 16), so there is no Edge setup.

export async function register() {
  // NEXT_RUNTIME is set by Next.js itself (not one of our settings, so not in src/lib/env.ts)
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
}

// Errors thrown while rendering pages, in server actions and route handlers.
export const onRequestError = Sentry.captureRequestError;
