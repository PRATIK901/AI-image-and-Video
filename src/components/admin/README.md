# src/components/admin

Pieces of the admin pages (`/admin`, `ADMIN_EMAILS` only). Buttons call the actions in
`src/app/admin/*/actions.ts`, which check `requireAdmin()` themselves.

- `admin-nav.tsx` — the admin menu (in `src/app/admin/layout.tsx`, only for admins).
- `use-admin-action.ts` — runs an admin action: toast + page refresh; `adminSelectClass`.
- `daily-chart.tsx` — simple daily bar chart (one or two series, hover, "Show as table").
- `pager.tsx` — Newer / Older links under the lists.
- `audit-list.tsx` — audit log rows (audit page, blocked-content tab).
- `suspend-controls.tsx` — suspend (reason + note) / lift the suspension.
- `job-actions.tsx` — ask the provider again, stop + refund, retry the ad, refund a finished job.
- `model-editor.tsx` — one model's fields (`ModelRowEditor`) and a tier's preset (`PresetEditor`).
- `report-actions.tsx` — review / resolve / dismiss a report, turn its link off.
- `billing-admin-forms.tsx` — plan paid (activate / renew), top-up paid, bonus credits /
  correction, cancel (`/admin/billing` and the workspace view of `/admin/users`).
- `send-test-email.tsx` — "Send me a test" on `/admin/emails`.
