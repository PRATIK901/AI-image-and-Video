import * as Sentry from "@sentry/node";
import { privateDataCollection, scrubBreadcrumb, scrubReport } from "@/lib/sentry-options";

// Sentry for the render worker: failed render tasks and crashes, with the same privacy rules
// as the website (no personal data, secrets scrubbed: src/lib/sentry-options.ts). Off while
// SENTRY_DSN is empty. Error locations point at our TypeScript files: the bundle ships with
// its source map and Node runs with --enable-source-maps (Dockerfile).

let started = false;

export function startMonitoring(options: { dsn?: string; workerId: string; release?: string }) {
  if (!options.dsn) return;
  Sentry.init({
    dsn: options.dsn,
    release: options.release,
    // errors only: no performance tracing (and none of its code hooks, which need files
    // the one-file bundle doesn't ship)
    tracesSampleRate: 0,
    enableRuntimeChannelInjection: false,
    // the worker's name, not the machine's
    serverName: options.workerId,
    dataCollection: privateDataCollection,
    beforeSend: scrubReport,
    beforeBreadcrumb: scrubBreadcrumb,
    initialScope: { tags: { service: "render-worker" } },
  });
  started = true;
}

/** What the worker was doing (shown as tags in Sentry; ids only, never file contents). */
export type ErrorContext = { stage: string; taskId?: string; kind?: string; format?: string };

export function reportError(error: unknown, context: ErrorContext) {
  if (!started) return;
  Sentry.captureException(error, { tags: context });
}

/** Sends what is still waiting (before the process stops). */
export async function flushMonitoring() {
  if (started) await Sentry.flush(2000);
}
