import createMDX from "@next/mdx";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { publicEnv, serverEnv } from "./src/lib/env.ts";
import { securityHeaders } from "./src/lib/security-headers.ts";

/**
 * Stored files (R2_PUBLIC_URL) may be resized by next/image. Read when the app builds / starts:
 * after changing R2_PUBLIC_URL, redeploy. Empty until R2 is set up (pages still work).
 */
function r2ImagePatterns(): URL[] {
  try {
    return [new URL(`${serverEnv.R2_PUBLIC_URL.replace(/\/+$/, "")}/**`)];
  } catch {
    return [];
  }
}

/** A setting's value, or null when it is empty or wrong (the headers then leave that host out). */
function setting(read: () => string | undefined): string | null {
  try {
    return read() || null;
  } catch {
    return null;
  }
}

/** CSP, HSTS, X-Frame-Options… on every response (src/lib/security-headers.ts). */
const headers = securityHeaders({
  appUrl: publicEnv.NEXT_PUBLIC_APP_URL,
  supabaseUrl: setting(() => publicEnv.NEXT_PUBLIC_SUPABASE_URL),
  mediaUrl: setting(() => serverEnv.R2_PUBLIC_URL),
  r2AccountId: setting(() => serverEnv.R2_ACCOUNT_ID),
  posthogHost: setting(() => publicEnv.NEXT_PUBLIC_POSTHOG_HOST),
  sentryDsn: setting(() => publicEnv.NEXT_PUBLIC_SENTRY_DSN),
  // set by Next.js itself (not one of our settings): `next dev` needs eval() for React
  dev: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  cacheComponents: true,
  // don't announce the framework in an "X-Powered-By" header
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers }];
  },
  partialPrefetching: true,
  // Lets the blog import .mdx files (posts live in src/content/blog/).
  pageExtensions: ["ts", "tsx", "mdx"],
  images: {
    remotePatterns: r2ImagePatterns(),
    qualities: [75],
    // Our files never change (every new version gets a new name), so resized copies may be kept
    // for a month: fewer resizes, which Vercel counts (see DOCUMENTATION.md, "Speed").
    minimumCacheTTL: 2_678_400,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// MDX support for the blog. Styles for headings, lists, links… are in src/mdx-components.tsx.
const withMDX = createMDX({});

/**
 * Sentry's build step: uploads the browser and server source maps (so errors show our real code
 * lines) when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are set, e.g. on Vercel. The
 * browser source maps are always removed from the build afterwards: never served to visitors.
 */
function sentryBuild() {
  let token: string | undefined, org: string | undefined, project: string | undefined;
  try {
    ({ SENTRY_AUTH_TOKEN: token, SENTRY_ORG: org, SENTRY_PROJECT: project } = serverEnv);
  } catch {
    // a wrong value: no upload (npm run env:check says what is wrong)
  }
  const upload = Boolean(token && org && project);
  return {
    org,
    project,
    authToken: token,
    // quiet unless it uploads; no usage data sent to Sentry about our builds
    silent: !upload,
    telemetry: false,
    widenClientFileUpload: true,
    sourcemaps: { upload, delete: true },
    // we only report errors: leave out Sentry's tracing and debug code (smaller bundles)
    bundleSizeOptimizations: { excludeDebugStatements: true, excludeTracing: true },
  };
}

export default withSentryConfig(withMDX(nextConfig), sentryBuild());
