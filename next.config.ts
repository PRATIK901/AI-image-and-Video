import createMDX from "@next/mdx";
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

export default withMDX(nextConfig);
