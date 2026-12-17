import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Lets the blog import .mdx files (posts live in src/content/blog/).
  pageExtensions: ["ts", "tsx", "mdx"],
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
