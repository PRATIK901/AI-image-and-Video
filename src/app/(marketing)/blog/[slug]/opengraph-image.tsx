import { notFound } from "next/navigation";
import { blogPosts, getPost } from "@config/blog";
import { siteConfig } from "@config/site";
import { ogContentType, ogSize, renderOgImage } from "@/lib/og-image";

// Share image for each blog post, with its title (generated at build time).
export const alt = `${siteConfig.name} blog post`;
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  return renderOgImage({ eyebrow: "Blog", title: post.title, subtitle: post.description });
}
