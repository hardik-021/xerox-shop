/**
 * app/api/owner/login/route.js
 *
 * POST /api/owner/login
 * Authenticates the owner credentials.
 * Sets the owner session cookie upon successful verification.
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body || {};

    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();

    if (
      cleanEmail === "nokamsanjay123@gmail.com" &&
      cleanPassword === "9909029255"
    ) {
      const cookieStore = await cookies();
      cookieStore.set("owner_dev_session", "true", {
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });

      return NextResponse.json({ ok: true });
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
