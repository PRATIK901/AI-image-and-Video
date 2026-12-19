# src/app/admin

Internal admin pages at `/admin` (this one IS part of the URL). Only the person signed in with
`ADMIN_EMAIL` may open them: every page calls `requireAdmin()` (`src/server/admin.ts`) on the
server, inside `<Suspense>`, and every server action calls it again first. Everyone else gets a 404. Pages are `noindex`.

Built:

- `billing/` — the "manual" payment desk: find a workspace (owner email, name or id), record a UPI
  payment for a plan or a top-up pack, give bonus credits, cancel a plan (`actions.ts` →
  `src/server/billing/manual.ts`). Forms: `src/components/admin/billing-admin-forms.tsx`.

- `emails/` — every email template with sample data (inbox preview + plain text), "Send me a
  test" (to the admin), and the latest emails in the outbox with status, tries and errors.

Planned: users, jobs, refunds, the `models` table and moderation.
