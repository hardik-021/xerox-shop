/**
 * app/api/owner/sales/route.js
 *
 * GET /api/owner/sales - Combined sales report (paid online orders + counter bill payments).
 * Per Architecture.md and Phase 9C:
 * - Online earnings: orders where payment_status = 'paid', grouped by paid_at.
 * - Counter earnings: bill_payments, grouped by paid_at.
 * - Unpaid bill balances are calculated and shown separately.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { aggregateCombinedSales } from "../../../../lib/billing.js";

export async function GET(request) {
  try {
    const { supabase } = await requireOwner();
    const { searchParams } = new URL(request.url);

    const mode = searchParams.get("mode") === "monthly" ? "monthly" : "daily";
    const now = new Date();
    const year = searchParams.get("year")
      ? parseInt(searchParams.get("year"), 10)
      : now.getFullYear();
    const month = searchParams.get("month") || String(now.getMonth() + 1).padStart(2, "0");

    // 1. Fetch paid online orders
    const { data: orders, error: ordersErr } = await supabase
      .from("orders")
      .select("id, token, total_price, payment_method, payment_status, paid_at, created_at")
      .eq("payment_status", "paid");

    if (ordersErr) {
      return NextResponse.json({ ok: false, error: ordersErr.message }, { status: 500 });
    }

    // 2. Fetch counter bill payments
    const { data: payments, error: paymentsErr } = await supabase
      .from("bill_payments")
      .select("id, bill_id, amount, mode, paid_at, created_at");

    if (paymentsErr) {
      return NextResponse.json({ ok: false, error: paymentsErr.message }, { status: 500 });
    }

    // 3. Fetch bills for unpaid balance tracking
    const { data: bills, error: billsErr } = await supabase
      .from("bills")
      .select("id, bill_no, customer_name, total_amount, paid_amount, balance_amount, status, created_at");

    if (billsErr) {
      return NextResponse.json({ ok: false, error: billsErr.message }, { status: 500 });
    }

    const aggregated = aggregateCombinedSales(orders || [], payments || [], bills || [], {
      mode,
      year,
      month,
    });

    return NextResponse.json({
      ok: true,
      ...aggregated,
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
