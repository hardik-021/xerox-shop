/**
 * app/api/owner/orders/[id]/route.js
 *
 * PATCH /api/owner/orders/[id]
 * Updates an order's status (pending, in_progress, ready, collected)
 * or marks it paid (sets paid_at and payment_status = 'paid').
 * Requires authenticated owner session.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../../lib/auth.js";

export async function PATCH(request, { params }) {
  try {
    const { supabase } = await requireOwner();
    const { id } = await params;
    const body = await request.json();

    const updates = {
      updated_at: new Date().toISOString(),
    };

    if (body.status) {
      updates.status = body.status;
      if (body.status === "collected" || body.status === "done") {
        updates.completed_at = new Date().toISOString();
      }
    }

    if (body.mark_paid) {
      updates.payment_status = "paid";
      updates.paid_at = new Date().toISOString();
    } else if (body.payment_status) {
      updates.payment_status = body.payment_status;
      if (body.payment_status === "paid" && !updates.paid_at) {
        updates.paid_at = new Date().toISOString();
      }
    }

    const { data: updated, error } = await supabase
      .from("orders")
      .update(updates)
      .eq("id", id)
      .select(`
        *,
        files:order_files (*)
      `)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
