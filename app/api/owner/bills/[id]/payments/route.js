/**
 * app/api/owner/bills/[id]/payments/route.js
 *
 * POST /api/owner/bills/[id]/payments - Record payment (advance or later).
 * Updates public.bill_payments and recalculates paid_amount & balance_amount on public.bills.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../../../lib/auth.js";
import { recordBillPayment, formatBillNo, parseNum, PAYMENT_MODES } from "../../../../../../lib/billing.js";

export async function POST(request, { params }) {
  try {
    const { supabase } = await requireOwner();
    const { id } = await params;
    const body = await request.json();

    const amount = parseNum(body.amount);
    const mode = body.mode || "cash";
    const notes = body.notes ? String(body.notes).trim() : null;

    if (amount <= 0) {
      return NextResponse.json(
        { ok: false, error: "Payment amount must be greater than zero" },
        { status: 400 }
      );
    }

    if (!PAYMENT_MODES.includes(mode)) {
      return NextResponse.json(
        { ok: false, error: `Payment mode must be one of: ${PAYMENT_MODES.join(", ")}` },
        { status: 400 }
      );
    }

    // 1. Fetch current bill
    const { data: bill, error: billFetchErr } = await supabase
      .from("bills")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (billFetchErr || !bill) {
      return NextResponse.json({ ok: false, error: "Bill not found" }, { status: 404 });
    }

    // 2. Insert into bill_payments
    const { data: payment, error: paymentInsertErr } = await supabase
      .from("bill_payments")
      .insert({
        bill_id: id,
        amount,
        mode,
        notes,
        paid_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (paymentInsertErr) {
      return NextResponse.json(
        { ok: false, error: `Failed to record payment: ${paymentInsertErr.message}` },
        { status: 500 }
      );
    }

    // 3. Recalculate total paid from all payments for this bill
    const { data: allPayments } = await supabase
      .from("bill_payments")
      .select("amount")
      .eq("bill_id", id);

    const totalPaidSum = (allPayments || []).reduce(
      (acc, p) => acc + parseNum(p.amount),
      0
    );

    const newTotals = recordBillPayment(0, bill.total_amount, totalPaidSum);

    // 4. Update bill row with new paid and balance amounts
    const { data: updatedBill, error: billUpdateErr } = await supabase
      .from("bills")
      .update({
        paid_amount: newTotals.paid,
        balance_amount: newTotals.balance,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select(`
        *,
        items:bill_items (*),
        payments:bill_payments (*)
      `)
      .single();

    if (billUpdateErr) {
      return NextResponse.json(
        { ok: false, error: `Failed to update bill balance: ${billUpdateErr.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      payment,
      bill: {
        ...updatedBill,
        bill_no_formatted: formatBillNo(updatedBill.bill_no),
      },
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { ok: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
