-- Billing (part 1 of 2): a new kind of credit_ledger row, 'expire' (unused credits that ran out).
-- A new enum value can't be used in the same transaction that adds it, so the functions that
-- write it are in the next migration (…_billing.sql).

alter type public.credit_entry_type add value if not exists 'expire';
