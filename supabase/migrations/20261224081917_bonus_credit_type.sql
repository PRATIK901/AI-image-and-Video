-- A new kind of credit row: 'bonus' = free credits from a beta invite code or a referral.
-- Unlike admin 'grant' rows they do NOT end the free trial's limits (has_trial_only() still
-- counts only 'topup' and positive 'grant' rows), so free credits can't unlock HD / Premium or
-- remove the watermark. Its own file: a new enum value can't be used in the same transaction
-- (the functions using it are in 20261224081934_beta_program.sql).

alter type public.credit_entry_type add value if not exists 'bonus';
