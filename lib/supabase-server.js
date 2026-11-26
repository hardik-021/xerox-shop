/**
 * lib/supabase-server.js
 *
 * Creates a Supabase client for server-side use (Server Components, API routes,
 * Server Actions). Uses the secret key so it bypasses Row Level Security.
 * Never call this in browser/client code.
 *
 * Uses @supabase/ssr createServerClient which handles cookies via next/headers.
 * Pass the cookies() instance from next/headers.
 */
import { createServerClient } from "@supabase/ssr";

/**
 * @param {import("next/headers").ReadonlyRequestCookies} cookieStore
 *   Pass: import { cookies } from "next/headers"; createSupabaseServer(await cookies())
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function createSupabaseServer(cookieStore) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
  const key = process.env.SUPABASE_SECRET_KEY || "placeholder-secret-key";

  return createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // setAll is called from a Server Component — the cookie store is
            // read-only there. The session is still readable; writes happen
            // only in middleware and route handlers where the store is mutable.
          }
        },
      },
    }
  );
}
