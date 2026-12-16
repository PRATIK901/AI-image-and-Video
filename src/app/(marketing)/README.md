# src/app/(marketing)

Public website pages: landing page, pricing, examples, festival templates, legal pages.

- The brackets make this a **route group**: the folder name is NOT part of the URL.
  `src/app/(marketing)/pricing/page.tsx` is served at `/pricing`.
- These pages share a marketing layout (top nav + footer).
- No login needed.

Files so far:

- `layout.tsx` — skip-to-content link, `<Navbar />`, the page, `<Footer />`.
- `page.tsx` — home page `/` (temporary hero until the real landing page is built).
