// Blog posts at /blog/<slug>.
//
// To add a post:
//   1. Write it in src/content/blog/<slug>.mdx (Markdown; start with the first paragraph —
//      the title, date and description come from here, not from the file).
//   2. Add an entry below (newest first). The blog index, sitemap and share images
//      pick it up automatically.
//
// Rules: claims must be true and provable; follow the script rules in CLAUDE.md
// (no fake testimonials, medical or income claims) in any example hooks or scripts.

import { siteConfig } from "@config/site";

export type BlogPost = {
  slug: string;
  title: string;
  /** Meta description and teaser on /blog (keep under ~155 characters). */
  description: string;
  /** Publish date, YYYY-MM-DD. */
  date: string;
  /** Last real change, YYYY-MM-DD (used by the sitemap). Defaults to `date`. */
  updated?: string;
  author: string;
  readingMinutes: number;
  tags: string[];
};

const team = `${siteConfig.name} team`;

export const blogPosts: BlogPost[] = [
  {
    slug: "5-hooks-for-indian-d2c-ads",
    title: "5 hooks that work for Indian D2C ads",
    description:
      "Five hook styles to test in the first 3 seconds of your Reels ads — with Hinglish examples and the claims to avoid.",
    date: "2026-12-17",
    author: team,
    readingMinutes: 5,
    tags: ["Hooks", "Creative strategy"],
  },
  {
    slug: "what-are-ai-ugc-ads",
    title: "What are AI UGC ads?",
    description:
      "AI UGC ads explained: what they are, how they're made, when they beat filmed creator videos, and how to use them honestly.",
    date: "2026-12-17",
    author: team,
    readingMinutes: 6,
    tags: ["AI UGC", "Basics"],
  },
];

export const blogContent = {
  eyebrow: "Blog",
  title: "Notes on making ads that sell",
  description: "Practical guides on AI UGC ads, hooks and creative testing for D2C brands.",
  back: "All posts",
  ctaTitle: "Make your next ad with AI",
};

/** "/blog/<slug>" */
export const postHref = (slug: string) => `${siteConfig.links.blog.href}/${slug}`;

export function getPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

/** "17 December 2026" — fixed format, so server and browser always show the same text. */
export function formatPostDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
