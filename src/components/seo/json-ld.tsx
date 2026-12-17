// Adds JSON-LD structured data to a page (build it with the helpers in src/lib/seo.ts).
// "<" is escaped so text from config can never close the <script> tag (XSS protection,
// as recommended in the Next.js JSON-LD guide).
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
