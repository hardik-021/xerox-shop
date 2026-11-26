/**
 * lib/supabase-server.js
 *
 * Creates a Supabase client for server-side use (Server Components, API routes,
 * Server Actions). Uses the secret key so it bypasses Row Level Security.
 * Never call this in browser/client code.
 *
 * Reads env vars dynamically via bracket notation so Webpack/Next.js build-time
 * DefinePlugin does not inline them as undefined on Cloudflare Workers.
 */
import { createServerClient } from "@supabase/ssr";

function readRuntimeEnv(name) {
  const cfEnv = globalThis[Symbol.for("__cloudflare-context__")]?.env;
  return (
    process.env[name] ||
    (cfEnv && typeof cfEnv[name] === "string" ? cfEnv[name] : "") ||
    ""
  );
}

export function getSupabaseEnv() {
  const url =
    readRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL") ||
    readRuntimeEnv("SUPABASE_URL") ||
    "";
  const key = readRuntimeEnv("SUPABASE_SECRET_KEY") || "";
  return { url, key };
}

export function hasSupabaseConfig() {
  const { url, key } = getSupabaseEnv();
  return Boolean(
    url &&
      key &&
      !url.includes("placeholder.supabase.co") &&
      !key.includes("placeholder-secret-key")
  );
}

/**
 * @param {import("next/headers").ReadonlyRequestCookies} cookieStore
 *   Pass: import { cookies } from "next/headers"; createSupabaseServer(await cookies())
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function createSupabaseServer(cookieStore) {
  const { url: rawUrl, key: rawKey } = getSupabaseEnv();
  const url = rawUrl || "https://placeholder.supabase.co";
  const key = rawKey || "placeholder-secret-key";

  return createServerClient(url, key, {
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
          // read-only there.
        }
      },
    },
  });
}
