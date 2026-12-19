# src/components/admin

Pieces of the admin pages (`/admin`, `ADMIN_EMAIL` only).

- `billing-admin-forms.tsx` — `/admin/billing` forms for one workspace: plan paid (activate /
  renew), top-up paid, bonus credits / correction, cancel. They call the actions in
  `src/app/admin/billing/actions.ts`, which check `requireAdmin()` themselves.
- `send-test-email.tsx` — "Send me a test" on `/admin/emails`.
