/**
 * app/api/owner/products/route.js
 *
 * GET /api/owner/products - List billing products (with DEFAULT_PRODUCTS fallback).
 * PUT /api/owner/products - Update or seed billing products.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { DEFAULT_PRODUCTS, UNITS } from "../../../../lib/billing.js";

export async function GET() {
  try {
    const { supabase } = await requireOwner();

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return NextResponse.json({ ok: true, products: DEFAULT_PRODUCTS });
    }

    // Map database rows to UI product shape
    const products = data.map((row) => ({
      id: row.id,
      slug: row.slug || row.id,
      gu: row.name_gu,
      en: row.name_en || "",
      unit: row.unit || "pc",
      rate: Number(row.rate) || 0,
      qty: Number(row.default_qty) || 1,
      sort_order: row.sort_order ?? 0,
      active: row.active ?? true,
    }));

    return NextResponse.json({ ok: true, products });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: true, products: DEFAULT_PRODUCTS });
  }
}

export async function PUT(request) {
  try {
    const { supabase } = await requireOwner();
    const payload = await request.json();

    if (!Array.isArray(payload) || payload.length === 0) {
      return NextResponse.json(
        { error: "Products array is required" },
        { status: 400 }
      );
    }

    const rowsToUpsert = payload.map((p, idx) => {
      const id = String(p.id || p.slug || `prod_${Date.now()}_${idx}`).trim();
      const slug = String(p.slug || id).trim();
      const name_gu = String(p.gu || p.name_gu || "").trim();
      const name_en = String(p.en || p.name_en || "").trim();
      const unit = UNITS[p.unit] ? p.unit : "pc";
      const rate = Math.max(Number(p.rate) || 0, 0);
      const default_qty = Math.max(parseInt(p.qty || p.default_qty || 1, 10), 1);

      return {
        id,
        slug,
        name_gu: name_gu || id,
        name_en: name_en || null,
        unit,
        rate,
        default_qty,
        sort_order: idx + 1,
        active: p.active !== false,
        updated_at: new Date().toISOString(),
      };
    });

    const { data, error } = await supabase
      .from("products")
      .upsert(rowsToUpsert, { onConflict: "id" })
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, products: data });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
