import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogContent, blogPosts, formatPostDate, getPost } from "@config/blog";
import { freeTrialLine } from "@config/pricing";
import { siteConfig } from "@config/site";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { articleJsonLd, pageMetadata } from "@/lib/seo";

// Blog posts /blog/<slug>. Post details: config/blog.ts; text: src/content/blog/<slug>.mdx.
export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

const postPath = (slug: string) => `${siteConfig.links.blog.href}/${slug}`;

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: postPath(slug),
    type: "article",
    publishedTime: post.date,
    ownImage: true,
  });
}

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  // Only slugs listed in config/blog.ts get here, so the file always exists.
  const { default: Post } = await import(`@/content/blog/${slug}.mdx`);

  return (
    <article className="px-4 pt-10 pb-20 sm:px-6 sm:pt-14 sm:pb-28">
      <JsonLd
        data={articleJsonLd({
          title: post.title,
          description: post.description,
          path: postPath(slug),
          date: post.date,
          updated: post.updated,
          author: post.author,
        })}
      />
      <div className="mx-auto max-w-[68ch]">
        <Link
          href={siteConfig.links.blog.href}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          {blogContent.back}
        </Link>

        <header className="mt-8">
          <ul className="flex flex-wrap gap-2" aria-label="Tags">
            {post.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
              >
                {tag}
              </li>
            ))}
          </ul>
          <h1 className="mt-4 text-4xl font-bold text-balance sm:text-5xl">{post.title}</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            {post.author} · <time dateTime={post.date}>{formatPostDate(post.date)}</time> ·{" "}
            {post.readingMinutes} min read
          </p>
        </header>

        <div className="mt-8 text-lg">
          <Post />
        </div>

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
