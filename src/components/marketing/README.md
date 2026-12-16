# src/components/marketing

Components used only on the public website.

- `navbar.tsx` — sticky glass navbar; becomes more solid when you scroll. Links come from `siteConfig.nav`.
- `mobile-menu.tsx` — full-screen menu for phones (accessible dialog: Esc closes it, focus stays inside).
- `footer.tsx` — brand, link columns, social icons, copyright year, "Made in India" line.
- `logo.tsx` — brand mark + name, links home.
- `social-icons.tsx` — Instagram / YouTube / X / LinkedIn icons (lucide v1 has no brand logos).

All names and links are read from `config/site.ts`.

Coming later: hero with autoplaying videos, pricing table, feature grid, FAQ.
