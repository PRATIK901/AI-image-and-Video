# src/components/brand-kit

The brand-kit editor at `/app/brand-kit` (page: `src/app/(dashboard)/app/brand-kit/page.tsx`).

- `brand-kit-editor.tsx` — the form (logos, colours + logo palette, caption font, tone, CTA,
  end-card style, website / Instagram) with the live preview and a sticky Save bar. Client.
- `brand-kit-preview.tsx` — two phone mockups: a caption over a sample frame and the end card.
  Colours come from `endCardLook()` / `captionHighlight()` in `src/lib/brand-kit.ts`.
- `brand-kit-actions.tsx` — `NewBrandKitButton`, `BrandKitActions` (make default, delete with a
  confirm dialog). Client.
- `caption-fonts.ts` — the curated caption fonts from `config/brand-kit.ts`, loaded with
  `next/font` (`captionFontClass[id]`). Add a font in both places.
