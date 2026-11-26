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

export async function GET(request) {
  try {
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
      return NextResponse.json({ error: error.message }, { status: 500 });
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
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
