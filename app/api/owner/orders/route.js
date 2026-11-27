/**
 * app/api/owner/orders/route.js
 *
 * GET /api/owner/orders
 * Returns the orders and requests queue for the owner dashboard.
 * Requires authenticated owner session.
 * Supports polling with ?since=<iso_timestamp>.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { getMissingSupabaseVars } from "../../../../lib/supabase-server.js";

export async function GET(request) {
  try {
    const missing = getMissingSupabaseVars();
    if (missing.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `Supabase is not configured on this server. Missing: ${missing.join(", ")}`,
          missing,
        },
        { status: 500 }
      );
    }

    const { supabase } = await requireOwner();
    const { searchParams } = new URL(request.url);
    const since = searchParams.get("since");

    let query = supabase
      .from("orders")
      .select(`
        *,
        files:order_files (
          id,
          field_key,
          file_path,
          file_name,
          file_size,
          page_count,
          mime_type,
          delete_after,
          deleted_at,
          created_at
        )
      `)
      .order("created_at", { ascending: false });

    if (since) {
      query = query.or(`updated_at.gt.${since},created_at.gt.${since}`);
    } else {
      query = query.limit(100);
    }

    const { data: orders, error } = await query;

    if (error) {
      console.error("[owner/orders] Supabase query error:", error.message);
      return NextResponse.json(
        {
          ok: false,
          error: error.message,
          code: error.code || null,
          details: error.details || null,
          hint: error.hint || null,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      orders: orders || [],
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const errMsg = err?.message || String(err) || "Unknown error fetching orders";
    console.error("[owner/orders] Unexpected error:", errMsg);
    return NextResponse.json({ ok: false, error: errMsg }, { status: 500 });
  }
}
