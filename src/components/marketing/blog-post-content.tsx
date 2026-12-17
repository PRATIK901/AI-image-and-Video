import { notFound } from "next/navigation";
import { formatPostDate, getPost, postHref } from "@config/blog";
import { JsonLd } from "@/components/seo/json-ld";
import { articleJsonLd } from "@/lib/seo";

// The part of a blog post page that depends on the slug: title, details and the MDX text.
// It reads `params` itself, inside the page's <Suspense>, so the page frame can be prefetched
// once and shared by all post links (instant navigation). Posts are still fully prerendered.
export async function BlogPostContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  // Only slugs listed in config/blog.ts get here, so the file always exists.
  const { default: Post } = await import(`@/content/blog/${slug}.mdx`);

  return (
    <>
      <JsonLd
        data={articleJsonLd({
          title: post.title,
          description: post.description,
          path: postHref(slug),
          date: post.date,
          updated: post.updated,
          author: post.author,
        })}
      />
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
    </>
  );
}
