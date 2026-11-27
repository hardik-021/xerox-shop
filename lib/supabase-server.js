/**
 * lib/supabase-server.js
 *
 * Creates a Supabase client for server-side use (Server Components, API routes,
 * Server Actions). Uses the secret key so it bypasses Row Level Security.
 * Never call this in browser/client code.
 *
 * Reads runtime env vars from Cloudflare Worker context (`getCloudflareContext`)
 * first, then falls back to `Reflect.get(process.env, name)` so Next.js
 * build-time DefinePlugin cannot inline NEXT_PUBLIC_* as undefined on Workers.
 */
import { createServerClient } from "@supabase/ssr";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Reads a runtime environment variable from Cloudflare Workers context or Node process.env.
 * @param {string} name
 * @returns {string}
 */
export function readRuntimeEnv(name) {
  try {
    const ctx = getCloudflareContext({ async: false });
    const val = ctx?.env?.[name];
    if (typeof val === "string" && val.length > 0) {
      return val;
    }
  } catch {
    // Outside Cloudflare request context (e.g. next dev, node --test, SSG)
  }

  const cfEnv = globalThis[Symbol.for("__cloudflare-context__")]?.env;
  if (cfEnv && typeof cfEnv[name] === "string" && cfEnv[name].length > 0) {
    return cfEnv[name];
  }

  const procEnv = globalThis["process"]?.env;
  const procVal = procEnv ? Reflect.get(procEnv, name) : "";
  return typeof procVal === "string" ? procVal : "";
}

export function getSupabaseEnv() {
  const url =
    readRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL") ||
    readRuntimeEnv("SUPABASE_URL") ||
    "";
  const key = readRuntimeEnv("SUPABASE_SECRET_KEY") || "";
  return { url, key };
}

/**
 * Returns names of any missing or placeholder Supabase server env vars.
 * Never returns or logs secret values.
 * @returns {string[]}
 */
export function getMissingSupabaseVars() {
  const { url, key } = getSupabaseEnv();
  const missing = [];

  if (!url || url.includes("placeholder.supabase.co")) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!key || key.includes("placeholder-secret-key")) {
    missing.push("SUPABASE_SECRET_KEY");
  }

  if (missing.length > 0) {
    console.error(
      `[supabase-config] Missing or placeholder environment variable(s): ${missing.join(", ")}`
    );
  }

  return missing;
}

export function hasSupabaseConfig() {
  return getMissingSupabaseVars().length === 0;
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
