import createMDX from "@next/mdx";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { serverEnv } from "./src/lib/env.ts";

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

const nextConfig: NextConfig = {
  cacheComponents: true,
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
