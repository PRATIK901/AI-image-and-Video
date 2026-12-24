import * as Sentry from "@sentry/nextjs";
import { publicEnv } from "@/lib/public-env";
import { privateDataCollection, scrubBreadcrumb, scrubReport } from "@/lib/sentry-options";

// Sentry on the server (pages, server actions, route handlers, webhooks, crons). Loaded by
// src/instrumentation.ts. Off while NEXT_PUBLIC_SENTRY_DSN is empty.

const dsn = publicEnv.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    // errors only: no performance tracing
    tracesSampleRate: 0,
    dataCollection: privateDataCollection,
    beforeSend: scrubReport,
    beforeBreadcrumb: scrubBreadcrumb,
    // Our code catches many errors itself and writes them with console.error ("Generate
    // failed: …"). This sends those too, so every logged server error shows up in Sentry.
    integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
  });
}
