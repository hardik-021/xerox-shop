/**
 * app/api/owner/bills/[id]/route.js
 *
 * GET /api/owner/bills/[id] - Fetch single bill with items and payments.
 * PATCH /api/owner/bills/[id] - Update job status and/or notes.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../../lib/auth.js";
import { JOB_STATUSES, formatBillNo } from "../../../../../lib/billing.js";

export async function GET(request, { params }) {
  try {
    const { supabase } = await requireOwner();
    const { id } = await params;

    const { data: bill, error } = await supabase
      .from("bills")
      .select(`
        *,
        items:bill_items (*),
        payments:bill_payments (*)
      `)
      .eq("id", id)
      .maybeSingle();

    if (error || !bill) {
      return NextResponse.json({ ok: false, error: "Bill not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      bill: {
        ...bill,
        bill_no_formatted: formatBillNo(bill.bill_no),
      },
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: false, error: "Failed to fetch bill" }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const { supabase } = await requireOwner();
    const { id } = await params;
    const body = await request.json();

    const updates = {};

    if (body.status !== undefined) {
      if (!JOB_STATUSES.includes(body.status)) {
        return NextResponse.json(
          { ok: false, error: `Status must be one of: ${JOB_STATUSES.join(", ")}` },
          { status: 400 }
        );
      }
      updates.status = body.status;
    }

    if (body.notes !== undefined) {
      updates.notes = String(body.notes).trim() || null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ ok: false, error: "No fields to update" }, { status: 400 });
    }

    updates.updated_at = new Date().toISOString();

    const { data: updatedBill, error } = await supabase
      .from("bills")
      .update(updates)
      .eq("id", id)
      .select(`
        *,
        items:bill_items (*),
        payments:bill_payments (*)
      `)
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      bill: {
        ...updatedBill,
        bill_no_formatted: formatBillNo(updatedBill.bill_no),
      },
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: false, error: err?.message || "Internal server error" }, { status: 500 });
  }
}
