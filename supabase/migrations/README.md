# supabase/migrations

SQL files that build the database, applied in order (oldest first): tables, Row Level
Security policies, and the Postgres functions that change credits atomically
(reserve, spend, refund, top-up). Balance = sum of the credit ledger.

Never edit a migration that has already been applied. Add a new file instead.
