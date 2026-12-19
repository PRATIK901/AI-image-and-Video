# Image studio components (`/app/images`)

- `image-set-form.tsx` — `ImageSetForm`: "Make product images" (product, 1–4 scenes, shape, notes,
  price) → `makeImageSet`. Client.
- `gallery-card.tsx` — `GalleryCard`: one gallery item (image, video, "Making…", failed) with its
  ⋮ menu: download, ad creative, remove background, upscale, the Animate dialog (product video or
  "Use as B-roll"), delete. Client.
- `gallery-live.tsx` — `GalleryLive`: reloads the page's data when the workspace's gallery
  changes (Supabase Realtime), only while something is being made. Client.
- `creative-editor.tsx` — `CreativeEditor`: the ad creative maker (canvas; drawing in
  `src/lib/creative-canvas.ts`). Exports PNG 1:1 / 4:5 / 9:16 with the AI label + note, saves to the
  gallery with `uploadToR2()` + `saveCreativeImage`. Client.

Data comes from `src/server/dashboard.ts` (`listStudioImages`, `getStudioImage`) and prices from
`getStudioPrices()` (`src/server/images.ts`). Choices live in `config/images.ts`.
