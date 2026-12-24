import { forgetUserIfSignedOut, startAnalytics } from "@/lib/analytics-client";
import { startMonitoring } from "@/lib/monitoring-client";

// Runs in the browser before the page becomes interactive (Next.js file convention). Keeps it
// light: Sentry and PostHog download later, when the browser is idle, so they never slow the
// first paint. Errors from before Sentry is ready are kept here and sent once it is.

const early: unknown[] = [];
const keepError = (event: ErrorEvent) => early.push(event.error ?? event.message);
const keepRejection = (event: PromiseRejectionEvent) => early.push(event.reason);
window.addEventListener("error", keepError);
window.addEventListener("unhandledrejection", keepRejection);

function whenIdle(task: () => void) {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(task, { timeout: 3000 });
  } else {
    setTimeout(task, 1500);
  }
}

whenIdle(() => {
  void startMonitoring().then((Sentry) => {
    window.removeEventListener("error", keepError);
    window.removeEventListener("unhandledrejection", keepRejection);
    // Sentry catches new errors itself from now on
    for (const error of early.splice(0)) Sentry?.captureException(error);
  });
  // PostHog only if this browser accepted analytics (cookie banner)
  startAnalytics();
});

// Every App Router navigation (e.g. the one right after signing out).
export function onRouterTransitionStart() {
  forgetUserIfSignedOut();
}
