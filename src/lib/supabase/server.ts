import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import type { Database } from "./types";

// Supabase client for the SERVER (server components, server actions, route handlers).
// Acts as the logged-in user (reads their session cookie), so Row Level Security still applies.
// It reads cookies, so with Cache Components use it only inside <Suspense> (or in actions / routes).
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  // Supabase checks the session's expiry with Date.now(). With partial prefetching, cookies() can
  // resolve while Next is still prerendering, so `io()` keeps that clock read out of the prerender.
  // In actions, route handlers and real requests it resolves at once.
  await io();
  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server components can't set cookies. That's fine: src/proxy.ts refreshes the
            // session on every protected page before it renders.
          }
        },
      },
    },
  );
}
