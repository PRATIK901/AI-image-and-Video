# src/components/products

Products at `/app/products` (pages: `src/app/(dashboard)/app/products/page.tsx` and
`[productId]/page.tsx`; server actions in `actions.ts` next to them).

- `add-product-dialog.tsx` — "Add product" dialog with two tabs: **Paste link** (`importProduct`:
  reads the page, writes benefits, copies photos) and **Upload manually** (form + photo uploader,
  `createProduct`). When a link can't be read, it opens the manual tab with what was found. Client.
- `product-editor.tsx` — the editable product card: photos (tick to use, move earlier / later,
  first ticked = main photo, add more), details, key benefits, target customer, pain points,
  description, sticky Save bar. Client.
- `product-details-fields.tsx` — name, brand, price + currency, product page, description: used by
  both forms.
- `delete-product-button.tsx` — "Delete" with a confirm dialog.
