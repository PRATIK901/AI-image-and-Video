import type { MetadataRoute } from "next";
import { blogPosts, postHref } from "@config/blog";
import { siteConfig, pathForUseCase, useCaseSlugs } from "@config/site";

// /sitemap.xml — every public page, so search engines can find them all.
// New use cases (config/site.ts) and blog posts (config/blog.ts) are added automatically.
// When you add a new kind of page, add its path to `staticPaths`.
const { links } = siteConfig;

const staticPaths = [
  "/",
  links.useCases.href,
  links.showcase.href,
  links.pricing.href,
  links.blog.href,
  links.about.href,
  links.contact.href,
  links.changelog.href,
  links.terms.href,
  links.privacy.href,
  links.refunds.href,
  links.acceptableUse.href,
  links.aiContentPolicy.href,
  links.grievance.href,
  siteConfig.auth.signup.href,
];

const url = (path: string) => new URL(path, siteConfig.url).toString();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...staticPaths.map((path) => ({ url: url(path) })),
    ...useCaseSlugs.map((slug) => ({ url: url(pathForUseCase(slug)) })),
    ...blogPosts.map((post) => ({
      url: url(postHref(post.slug)),
      lastModified: post.updated ?? post.date,
    })),
  ];
}
