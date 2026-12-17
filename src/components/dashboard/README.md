# src/components/dashboard

Components used only inside the signed-in app (`/app`).

App shell:

- `app-sidebar.tsx` — collapsible sidebar (remembers collapsed in this browser).
- `mobile-tab-bar.tsx` — phone bottom tab bar + "More" sheet.
- `nav-icons.tsx` — icon for each section in `config/app.ts`, `isActivePath()`.
- `app-top-bar.tsx` — top bar; the account parts stream in inside `<Suspense>`.
- `workspace-switcher.tsx`, `credit-pill.tsx` (live via Supabase Realtime), `notifications-menu.tsx`, `user-menu.tsx`.

Shared pieces for app pages:

- `page-header.tsx` — `PageContainer` (width + padding) and `PageHeader` (title row).
- `empty-state.tsx` — "nothing here yet" panel with icon, text and buttons.
- `skeletons.tsx` — loading placeholders (`CardGridSkeleton`, `ListSkeleton`, `PanelSkeleton`).
- `ad-card.tsx`, `festival-card.tsx` — cards for ads and festival templates.
- `uploader.tsx` — `<Uploader>`: drag-and-drop image upload straight to R2 with preview and progress
  (see DOCUMENTATION.md → "File storage and uploads").

Home (`/app`):

- `app-home.tsx` — page layout, one `<Suspense>` per section.
- `home/` — `home-sections.tsx` (data), `greeting.tsx`, `onboarding-checklist.tsx`, `paste-link-box.tsx`,
  `credit-usage-chart.tsx`.
