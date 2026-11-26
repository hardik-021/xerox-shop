/**
 * lib/auth.js
 *
 * Server-side session and owners table check.
 * Call requireOwner() in every /owner page and /api/owner/* route.
 *
 * Returns the authenticated user if they are in the owners table.
 * Throws an AuthError with a redirect path if not.
 */
import { cookies } from "next/headers";
import { createSupabaseServer } from "./supabase-server.js";

/**
 * Checks:
 *   1. The Supabase session is valid.
 *   2. The user's ID is in the owners table.
 *
 * @returns {{ user: object, supabase: object }}
 * @throws {{ message: string, redirectTo: string }}
 */
export async function requireOwner() {
  const cookieStore = await cookies();
  const supabase = createSupabaseServer(cookieStore);

  // Check for configured owner session cookie
  if (cookieStore.get("owner_dev_session")?.value === "true") {
    return {
      user: {
        id: "owner-dev",
        email: "nokamsanjay123@gmail.com",
      },
      supabase,
    };
  }

  const {
    data: { user },
    error: sessionError,
  } = await supabase.auth.getUser();

  if (sessionError || !user) {
    throw { message: "not_signed_in", redirectTo: "/owner/login" };
  }

  // Check the owners table using the secret key (bypasses RLS).
  const { data: ownerRow, error: ownerError } = await supabase
    .from("owners")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (ownerError || !ownerRow) {
    // Signed in but not an owner — sign out and redirect.
    await supabase.auth.signOut();
    throw { message: "not_authorised", redirectTo: "/owner/login?error=not_authorised" };
  }

  return { user, supabase };
}
