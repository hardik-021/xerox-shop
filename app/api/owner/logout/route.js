/**
 * app/api/owner/logout/route.js
 *
 * POST /api/owner/logout
 * Signs the user out via Supabase Auth and clears the session cookie.
 * The browser client then redirects to /owner/login.
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase-server.js";

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("owner_dev_session");
    const supabase = createSupabaseServer(cookieStore);
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Logout failed." }, { status: 500 });
  }
}
