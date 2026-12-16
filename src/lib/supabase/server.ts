import "server-only";

// Supabase client for the SERVER (server components, server actions, route handlers).
// Acts as the logged-in user (reads their session cookie), so Row Level Security still applies.
// Env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (via publicEnv in @/lib/env).
//
// TODO (auth prompt): run `npm install @supabase/ssr @supabase/supabase-js`, then build it with
//   createServerClient(url, anonKey, { cookies: … }) using `cookies()` from "next/headers",
// and change the return type from `Promise<never>` to `Promise<SupabaseClient<Database>>`.
export async function createSupabaseServerClient(): Promise<never> {
  throw new Error("Not set up yet: src/lib/supabase/server.ts (see the TODO in that file).");
}
