import type { MetadataRoute } from "next";
import { siteConfig } from "@config/site";

// /robots.txt — lets search engines crawl the public site, keeps them out of the app,
// the admin panel, server endpoints and the internal /design page.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/design"],
    },
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
    host: siteConfig.url,
  };
}
