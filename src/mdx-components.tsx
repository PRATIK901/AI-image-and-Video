import type { MDXComponents } from "mdx/types";
import Link from "next/link";

// Styles for blog posts written in MDX (src/content/blog/*.mdx). Required by @next/mdx.
// Each Markdown element (## heading, list, link, quote…) is mapped to a styled element here,
// so posts stay plain Markdown.
const components: MDXComponents = {
  h2: (props) => <h2 className="mt-12 mb-4 text-2xl font-semibold sm:text-3xl" {...props} />,
  h3: (props) => <h3 className="mt-8 mb-3 text-xl font-semibold" {...props} />,
  p: (props) => <p className="my-5 leading-8 text-muted-foreground" {...props} />,
  ul: (props) => (
    <ul className="my-5 list-disc space-y-2 pl-6 marker:text-brand-violet" {...props} />
  ),
  ol: (props) => (
    <ol className="my-5 list-decimal space-y-2 pl-6 marker:text-brand-violet" {...props} />
  ),
  li: (props) => <li className="pl-1 leading-7 text-muted-foreground" {...props} />,
  strong: (props) => <strong className="font-semibold text-foreground" {...props} />,
  blockquote: (props) => (
    <blockquote
      className="my-6 rounded-r-xl border-l-2 border-brand-violet bg-surface px-5 py-1 text-lg [&_p]:my-3 [&_p]:text-foreground"
      {...props}
    />
  ),
  hr: () => <hr className="my-10 border-border" />,
  code: (props) => (
    <code className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-sm" {...props} />
  ),
  // Links inside the site use Next.js <Link> (fast navigation); others open in a new tab.
  a: ({ href = "", children }) => {
    const className =
      "font-medium text-foreground underline decoration-brand-violet/60 underline-offset-4 hover:decoration-brand-violet";
    return href.startsWith("/") ? (
      <Link href={href} className={className}>
        {children}
      </Link>
    ) : (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },
};

export function useMDXComponents(): MDXComponents {
  return components;
}
