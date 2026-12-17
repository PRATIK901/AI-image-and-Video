import "server-only";

import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";
import type { Database } from "./types";

// Supabase ADMIN client: uses the secret key and BYPASSES Row Level Security.
// Only for trusted server code: onboarding, webhooks, credit ledger functions, admin panel.
// Never use it to answer a normal user request directly, and never import it in the browser.
export function createSupabaseAdminClient() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}
