import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { blogContent, blogPosts, formatPostDate } from "@config/blog";
import { siteConfig } from "@config/site";
import { SectionHeading } from "@/components/marketing/section-heading";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { StaggerChildren, StaggerItem } from "@/components/motion/stagger-children";
import { pageMetadata } from "@/lib/seo";

const { eyebrow, title, description } = blogContent;

export const metadata = pageMetadata({ title, description, path: siteConfig.links.blog.href });

// /blog — list of posts (newest first). Post list: config/blog.ts; texts: src/content/blog/.
export default function BlogPage() {
  return (
    <div className="relative isolate overflow-hidden px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <AnimatedGradient />
      <div className="mx-auto max-w-4xl">
        <SectionHeading
          as="h1"
          id="blog-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />
        <StaggerChildren as="ul" className="mt-12 space-y-4">
          {blogPosts.map((post) => (
            <StaggerItem as="li" key={post.slug}>
              <article className="group relative rounded-2xl glass p-6 transition-colors hover:bg-white/5 sm:p-8">
                <p className="text-sm text-muted-foreground">
                  <time dateTime={post.date}>{formatPostDate(post.date)}</time> ·{" "}
                  {post.readingMinutes} min read
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {/* The link covers the whole card (after: inset-0). */}
                  <Link
                    href={`${siteConfig.links.blog.href}/${post.slug}`}
                    className="after:absolute after:inset-0 after:rounded-2xl"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 text-muted-foreground">{post.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
                  {post.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
                <ArrowRightIcon
                  aria-hidden="true"
                  className="absolute top-8 right-6 size-5 text-brand-cyan transition-transform group-hover:translate-x-1 sm:right-8"
                />
              </article>
            </StaggerItem>
          ))}
        </StaggerChildren>
      </div>
    </div>
  );
}
