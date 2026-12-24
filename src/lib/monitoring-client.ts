import { publicEnv } from "@/lib/public-env";
import { privateDataCollection, scrubBreadcrumb, scrubReport } from "@/lib/sentry-options";

// Sentry in the browser. Downloads only when NEXT_PUBLIC_SENTRY_DSN is set, and only after the
// page has shown (so it never slows the first paint). Errors that happen before it has loaded
// are kept (instrumentation-client.ts) and sent once it is ready.

type Sentry = typeof import("@sentry/nextjs");

let loading: Promise<Sentry | null> | null = null;

/** Loads and starts Sentry once; resolves to null when it is switched off or failed to load. */
export function startMonitoring(): Promise<Sentry | null> {
  const dsn = publicEnv.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return Promise.resolve(null);
  loading ??= import("@sentry/nextjs")
    .then((Sentry) => {
      Sentry.init({
        dsn,
        // errors only: no performance tracing, no session replay
        tracesSampleRate: 0,
        dataCollection: privateDataCollection,
        beforeSend: scrubReport,
        beforeBreadcrumb: scrubBreadcrumb,
        // browser extensions and old cached pages cause errors we can't fix
        ignoreErrors: ["ResizeObserver loop", "Non-Error promise rejection captured"],
        denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari-web-extension:\/\//],
      });
      return Sentry;
    })
    .catch(() => {
      loading = null;
      return null;
    });
  return loading;
}

/** Sends an error to Sentry (for errors React caught in error.tsx; others are sent by Sentry). */
export function reportError(error: unknown) {
  void startMonitoring().then((Sentry) => Sentry?.captureException(error));
}
