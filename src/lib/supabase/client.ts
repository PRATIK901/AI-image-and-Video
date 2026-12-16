// Supabase client for the BROWSER (client components, "use client").
// Uses only the public keys, so Row Level Security protects the data.
// Env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (via publicEnv in @/lib/env).
//
// TODO (auth prompt): run `npm install @supabase/ssr @supabase/supabase-js`, then return
//   createBrowserClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY)
// and change the return type from `never` to `SupabaseClient<Database>`.
export function createSupabaseBrowserClient(): never {
  throw new Error("Not set up yet: src/lib/supabase/client.ts (see the TODO in that file).");
}
