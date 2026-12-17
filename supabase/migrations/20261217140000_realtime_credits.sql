-- =====================================================================================
-- 7. Live credit balance: send credit_ledger inserts to the browser (Supabase Realtime)
-- =====================================================================================
-- The credits pill in the app's top bar listens for new ledger rows of the current workspace.
-- Realtime still applies RLS: a user only receives rows of workspaces they belong to.

alter publication supabase_realtime add table public.credit_ledger;
