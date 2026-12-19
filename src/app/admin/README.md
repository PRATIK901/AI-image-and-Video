# src/app/admin

Internal admin pages at `/admin` (this one IS part of the URL). Only people signed in with an
email in `ADMIN_EMAILS` (comma-separated; empty = `ADMIN_EMAIL`) may open them: every page calls
`requireAdmin()` (`src/server/admin.ts`) on the server, inside `<Suspense>`, and every server
action calls it again first, then writes the audit log. Everyone else gets a 404. Pages are
`noindex`. `layout.tsx` adds the admin menu (`adminNav` in `config/admin.ts`).

- `page.tsx` — overview: signups, active workspaces, ads made, revenue, provider cost, gross
  margin, failure rate per model, daily charts (`src/server/admin-overview.ts`).
- `users/` — find people and workspaces; a person (suspend / unsuspend), a workspace (credit
  history, plan, credits ± with the billing forms).
- `jobs/` — every job with filters (failed, stuck, …); one job's input / output and fixes (ask
  the provider again, stop + refund, retry the ad, refund a finished job).
- `models/` — models (on / off, credits, cost, order, badge) and the ad tiers' presets.
- `reports/` — "Report this ad" reports (review, resolve, dismiss, turn the link off) and the
  blocked-content log.
- `audit/` — the audit log (admin actions, blocked content, credits), filters by kind,
  workspace and person.
- `billing/` — the "manual" payment desk: record a UPI payment for a plan or a top-up pack, give
  bonus credits, cancel a plan (`src/server/billing/manual.ts`).
- `emails/` — every email template with sample data, "Send me a test", the latest emails.

Tests: `admin-actions.test.ts` (users, jobs, models, reports actions), `billing/actions.test.ts`.
