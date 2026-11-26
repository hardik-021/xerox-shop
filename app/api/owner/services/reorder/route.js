/**
 * app/api/owner/services/reorder/route.js
 *
 * POST /api/owner/services/reorder
 * Batch update sort_order for a list of services.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../../lib/auth.js";

export async function POST(request) {
  try {
    const { supabase } = await requireOwner();
    const { items } = await request.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Invalid items array" }, { status: 400 });
    }

    // Update each item in parallel
    const updatePromises = items.map((item) =>
      supabase
        .from("services")
        .update({ sort_order: parseInt(item.sort_order, 10) })
        .eq("id", item.id)
    );

    await Promise.all(updatePromises);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to reorder services" }, { status: 500 });
  }
}
