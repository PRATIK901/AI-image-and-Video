import { cleanUrl } from "@/lib/analytics-url";
import { scrubDeep } from "@/lib/scrub";

// Settings every Sentry setup shares (browser, server, render worker): no personal data, no
// secrets. Plain objects and functions with no Next.js imports (the worker bundles this file).

/**
 * What Sentry may collect by itself: nothing about the person (no IP address, user, cookies,
 * headers, request / response bodies or address query values) and no variables of the code.
 * Checked against @sentry/core 11.29 (`DataCollection`).
 */
export const privateDataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
};

/** Sentry's `beforeSend`: every report is scrubbed of secrets and personal data (scrub.ts). */
export function scrubReport<T>(event: T): T {
  return scrubDeep(event);
}

type Breadcrumb = { data?: Record<string, unknown>; message?: string };

/**
 * Sentry's `beforeBreadcrumb` (the trail of clicks, page changes and requests before an error):
 * addresses lose their query values (they may hold a product link or a sign-in code).
 */
export function scrubBreadcrumb<T extends Breadcrumb>(breadcrumb: T): T {
  const data = breadcrumb.data && { ...breadcrumb.data };
  for (const key of ["url", "from", "to"]) {
    if (data && typeof data[key] === "string") data[key] = cleanUrl(data[key]);
  }
  return scrubDeep({ ...breadcrumb, ...(data && { data }) });
}
