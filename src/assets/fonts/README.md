# Fonts for generated images

Used by the share images (`src/lib/og-image.tsx`), because `next/og` needs the raw font files.
The website itself loads its fonts with `next/font/google` (see `src/app/layout.tsx`).

- `SpaceGrotesk-Bold.ttf` — Space Grotesk 700 (headings)
- `Inter-Medium.ttf` — Inter 500 (body text)

Both are free fonts from Google Fonts under the SIL Open Font License 1.1, which allows
bundling them with the app.
