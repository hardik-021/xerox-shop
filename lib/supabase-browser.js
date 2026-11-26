/**
 * lib/supabase-browser.js
 *
 * Creates a Supabase client for browser/client-side use.
 * Uses the publishable key (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).
 * Never put the secret key here.
 *
 * The browser client is used only for Auth state on the client side
 * (e.g. reading the session for the language switch). Data fetching
 * goes through API routes or Server Components using the server client.
 */
"use client";

import { createBrowserClient } from "@supabase/ssr";

let _client = null;

/**
 * Returns a singleton browser client.
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function getSupabaseBrowser() {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "placeholder-publishable-key";

    _client = createBrowserClient(
      url,
      key
    );
  }
  return _client;
}
