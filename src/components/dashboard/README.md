# src/components/dashboard

Components used only inside the signed-in app (`/app`).

App shell:

- `app-sidebar.tsx` — collapsible sidebar (remembers collapsed in this browser).
- `mobile-tab-bar.tsx` — phone bottom tab bar + "More" sheet.
  Both read the address (`usePathname`) inside `<Suspense>`: on pages with an id in the address
  (`/app/products/<id>`) they first show without an active link, so the page can still load instantly.
- `nav-icons.tsx` — icon for each section in `config/app.ts`, `isActivePath()`.
- `app-top-bar.tsx` — top bar; the account parts stream in inside `<Suspense>`.
- `workspace-switcher.tsx`, `credit-pill.tsx` (live via Supabase Realtime), `notifications-menu.tsx`, `user-menu.tsx`.

Shared pieces for app pages:

- `page-header.tsx` — `PageContainer` (width + padding) and `PageHeader` (title row).
- `empty-state.tsx` — "nothing here yet" panel with icon, text and buttons.
- `skeletons.tsx` — loading placeholders (`CardGridSkeleton`, `ListSkeleton`, `PanelSkeleton`,
  `BrandKitSkeleton`, `ProductListSkeleton`, `ProductSkeleton`).
- `form-parts.tsx` — `FormSection` (titled card; `as="fieldset"` for choices) and `FieldError`,
  shared by the brand-kit and product forms.
- `ad-card.tsx` — card for an ad (template cards live in `src/components/templates/`).
- `uploader.tsx` — `<Uploader>`: drag-and-drop image upload straight to R2 with preview and progress
  (`onUploaded` after each file, `onRemoved` when an uploaded file is taken off the list)
  (see DOCUMENTATION.md → "File storage and uploads").

Home (`/app`):

- `app-home.tsx` — page layout, one `<Suspense>` per section.
- `home/` — `home-sections.tsx` (data), `greeting.tsx`, `onboarding-checklist.tsx`, `paste-link-box.tsx`,
  `credit-usage-chart.tsx`.
