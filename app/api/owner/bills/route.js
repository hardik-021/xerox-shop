/**
 * app/api/owner/bills/route.js
 *
 * GET /api/owner/bills - Fetch recent bills with items and payments.
 * POST /api/owner/bills - Create new bill with items and initial payment.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { getMissingSupabaseVars } from "../../../../lib/supabase-server.js";
import {
  calcBillTotals,
  calcLineAmount,
  validateBill,
  formatBillNo,
  filterBills,
  parseNum,
} from "../../../../lib/billing.js";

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
    const limit = Math.min(parseInt(searchParams.get("limit") || "100", 10), 200);
    const q = searchParams.get("q") || "";
    const status = searchParams.get("status") || "all";
    const paymentStatus = searchParams.get("payment_status") || "all";

    const { data: bills, error } = await supabase
      .from("bills")
      .select(`
        *,
        items:bill_items (*),
        payments:bill_payments (*)
      `)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    const filtered = filterBills(bills || [], {
      query: q,
      status,
      paymentStatus,
    }).map((b) => ({
      ...b,
      bill_no_formatted: formatBillNo(b.bill_no),
    }));

    return NextResponse.json({ ok: true, bills: filtered });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to fetch bills" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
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
    const body = await request.json();

    const validation = validateBill(body);
    if (!validation.ok) {
      return NextResponse.json(
        { ok: false, error: validation.errors.join(", ") },
        { status: 400 }
      );
    }

    const {
      customer_name,
      phone = "",
      delivery_date = null,
      status = "received",
      notes = "",
      discount = 0,
      advance = 0,
      payment_mode = "cash",
      items = [],
    } = body;

    // Sanitize items and compute server-side totals
    const preparedItems = items.map((item, idx) => {
      const qty = parseNum(item.qty);
      const rate = parseNum(item.rate);
      const unit = item.unit || "pc";
      const amount = calcLineAmount(qty, rate, unit);

      return {
        product_id: item.product_id || item.id || item.p || null,
        item_name_gu: (item.item_name_gu || item.name || item.name_gu || "").trim(),
        item_name_en: (item.item_name_en || item.name_en || "").trim() || null,
        description: (item.description || item.desc || "").trim() || null,
        qty,
        unit,
        rate,
        amount,
        sort_order: idx + 1,
      };
    }).filter((it) => it.qty > 0 && it.rate > 0);

    if (preparedItems.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Add at least one item with valid quantity and rate" },
        { status: 400 }
      );
    }

    const totals = calcBillTotals(preparedItems, discount, advance);

    // Determine next bill number:
    // If sequence default works, insert will pick it up automatically.
    // In case sequence is not linked to column default in existing table,
    // we query max(bill_no) as resilient fallback.
    let nextNo = null;
    try {
      const { data: maxRow } = await supabase
        .from("bills")
        .select("bill_no")
        .order("bill_no", { ascending: false })
        .limit(1)
        .maybeSingle();

      nextNo = maxRow?.bill_no ? Number(maxRow.bill_no) + 1 : 1;
    } catch {
      nextNo = 1;
    }

    // 1. Insert bill
    const billInsertPayload = {
      customer_name: customer_name.trim(),
      phone: phone ? phone.trim() : null,
      delivery_date: delivery_date || null,
      status: status || "received",
      notes: notes ? notes.trim() : null,
      subtotal: totals.subtotal,
      discount: totals.discount,
      total_amount: totals.total,
      paid_amount: totals.paid,
      balance_amount: totals.balance,
    };

    // If nextNo was determined, assign it; if sequence is set up, Postgres can use nextval
    if (nextNo) {
      billInsertPayload.bill_no = nextNo;
    }

    const { data: bill, error: billError } = await supabase
      .from("bills")
      .insert(billInsertPayload)
      .select()
      .single();

    if (billError) {
      return NextResponse.json(
        { ok: false, error: `Failed to insert bill: ${billError.message}` },
        { status: 500 }
      );
    }

    // 2. Insert bill items
    const itemsPayload = preparedItems.map((it) => ({
      bill_id: bill.id,
      product_id: it.product_id,
      item_name_gu: it.item_name_gu,
      item_name_en: it.item_name_en,
      description: it.description,
      qty: it.qty,
      unit: it.unit,
      rate: it.rate,
      amount: it.amount,
      sort_order: it.sort_order,
    }));

    const { error: itemsError } = await supabase
      .from("bill_items")
      .insert(itemsPayload);

    if (itemsError) {
      // Clean up bill if item insertion fails
      await supabase.from("bills").delete().eq("id", bill.id);
      return NextResponse.json(
        { ok: false, error: `Failed to insert bill items: ${itemsError.message}` },
        { status: 500 }
      );
    }

    // 3. Insert payment if advance > 0
    const savedPayments = [];
    if (totals.paid > 0) {
      const paymentPayload = {
        bill_id: bill.id,
        amount: totals.paid,
        mode: payment_mode || "cash",
        notes: "Advance payment at bill creation",
        paid_at: new Date().toISOString(),
      };

      const { data: payRow, error: payErr } = await supabase
        .from("bill_payments")
        .insert(paymentPayload)
        .select()
        .single();

      if (payErr) {
        return NextResponse.json(
          { ok: false, error: `Bill created, but failed to record advance payment: ${payErr.message}` },
          { status: 500 }
        );
      }
      if (payRow) savedPayments.push(payRow);
    }

    return NextResponse.json({
      ok: true,
      bill: {
        ...bill,
        bill_no_formatted: formatBillNo(bill.bill_no),
        items: itemsPayload,
        payments: savedPayments,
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
