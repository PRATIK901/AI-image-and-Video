import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { blogContent, blogPosts, getPost, postHref } from "@config/blog";
import { freeTrialLine } from "@config/pricing";
import { siteConfig } from "@config/site";
import { BlogPostContent } from "@/components/marketing/blog-post-content";
import { BlogPostSkeleton } from "@/components/marketing/blog-post-skeleton";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

// Blog posts /blog/<slug>. Post details: config/blog.ts; text: src/content/blog/<slug>.mdx.
export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: postHref(slug),
    type: "article",
    publishedTime: post.date,
    ownImage: true,
  });
}

export default function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <article className="px-4 pt-10 pb-20 sm:px-6 sm:pt-14 sm:pb-28">
      <div className="mx-auto max-w-[68ch]">
        <Link
          href={siteConfig.links.blog.href}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground touch:min-h-11"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          {blogContent.back}
        </Link>

        {/* The slug is read inside this boundary (instant navigation, see BlogPostContent). */}
        <Suspense fallback={<BlogPostSkeleton />}>
          <BlogPostContent params={params} />
        </Suspense>

        <aside className="mt-14 rounded-3xl glass p-8 text-center glow-brand">
          <h2 className="text-2xl font-bold">{blogContent.ctaTitle}</h2>
          <p className="mt-2 text-muted-foreground">{freeTrialLine}</p>
          <Button
            size="lg"
            className="mt-6"
            nativeButton={false}
            render={<Link href={siteConfig.auth.signup.href} />}
          >
            {siteConfig.auth.signup.label}
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </aside>
      </div>
    </article>
  );
}
