/**
 * app/api/owner/sales/export/route.js
 *
 * GET /api/owner/sales/export - Download sales report as RFC 4180 CSV file.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../../lib/auth.js";
import { aggregateCombinedSales, generateSalesCSV } from "../../../../../lib/billing.js";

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

    const { data: orders } = await supabase
      .from("orders")
      .select("id, token, total_price, payment_method, payment_status, paid_at, created_at")
      .eq("payment_status", "paid");

    const { data: payments } = await supabase
      .from("bill_payments")
      .select("id, bill_id, amount, mode, paid_at, created_at");

    const { data: bills } = await supabase
      .from("bills")
      .select("id, bill_no, customer_name, phone, total_amount, paid_amount, balance_amount, status, created_at");

    const aggregated = aggregateCombinedSales(orders || [], payments || [], bills || [], {
      mode,
      year,
      month,
    });

    const prefix = aggregated.prefix;
    const csvContent = generateSalesCSV(aggregated.points, bills || [], prefix);

    return new NextResponse("\uFEFF" + csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="sales-${prefix}.csv"`,
      },
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to export CSV" }, { status: 500 });
  }
}
