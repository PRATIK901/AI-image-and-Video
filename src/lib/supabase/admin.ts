import "server-only";

// Supabase ADMIN client: uses the secret service-role key and BYPASSES Row Level Security.
// Only for trusted server code: webhooks, credit ledger functions, admin panel.
// Never use it to answer a normal user request directly.
// Env: NEXT_PUBLIC_SUPABASE_URL (publicEnv), SUPABASE_SERVICE_ROLE_KEY (serverEnv).
//
// TODO (database prompt): run `npm install @supabase/supabase-js`, then return
//   createClient(url, serverEnv.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
// and change the return type from `never` to `SupabaseClient<Database>`.
export function createSupabaseAdminClient(): never {
  throw new Error("Not set up yet: src/lib/supabase/admin.ts (see the TODO in that file).");
}
