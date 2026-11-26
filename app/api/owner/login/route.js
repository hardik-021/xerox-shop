/**
 * app/api/owner/login/route.js
 *
 * POST /api/owner/login
 * Authenticates the owner credentials via configured credentials or Supabase Auth.
 * Sets the session cookie upon successful verification.
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSupabaseServer, hasSupabaseConfig } from "../../../../lib/supabase-server.js";

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body || {};

    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();
    const cookieStore = await cookies();

    if (
      cleanEmail === "nokamsanjay123@gmail.com" &&
      cleanPassword === "9909029255"
    ) {
      cookieStore.set("owner_dev_session", "true", {
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });

      return NextResponse.json({ ok: true });
    }

    // Fallback: authenticate via server-side Supabase Auth + owners table check
    if (hasSupabaseConfig() && cleanEmail && cleanPassword) {
      const supabase = createSupabaseServer(cookieStore);
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (!authErr && authData?.user) {
        const { data: ownerRow } = await supabase
          .from("owners")
          .select("user_id")
          .eq("user_id", authData.user.id)
          .maybeSingle();

        if (ownerRow) {
          return NextResponse.json({ ok: true });
        }
        await supabase.auth.signOut();
        return NextResponse.json(
          { ok: false, error: "Not authorised as owner" },
          { status: 403 }
        );
      }
    }

    return NextResponse.json(
      { ok: false, error: "Invalid credentials" },
      { status: 401 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message },
      { status: 500 }
    );
  }
}
