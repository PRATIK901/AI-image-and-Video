# src/components/ui

shadcn/ui components (built on Base UI), restyled for the YourBrand dark theme.

Add new ones with (this also fixes their `cn` import automatically):

```bash
npm run ui:add -- card dialog
```

These files are generated, but they belong to us and can be edited.

Custom variants added on top of shadcn:

- `Button`: `default` = violet→cyan gradient with glow on hover, plus a `glow` variant (glass + glow).
- `Badge`: `fast`, `hd`, `premium`, `new` for quality tiers.
- `Card`: glass effect by default.
- `Slider`: `thumbLabel` prop for screen readers.
