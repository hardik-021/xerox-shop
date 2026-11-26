/**
 * app/api/owner/settings/route.js
 *
 * GET /api/owner/settings - Fetch shop settings row.
 * PUT /api/owner/settings - Update shop settings.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { validateSettings } from "../../../../lib/service-schema.js";
import { DEFAULT_SETTINGS } from "../../../../lib/catalog.js";

export async function GET() {
  try {
    const { supabase } = await requireOwner();

    const { data, error } = await supabase
      .from("settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ ok: true, settings: DEFAULT_SETTINGS });
    }

    return NextResponse.json({ ok: true, settings: data });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const { supabase } = await requireOwner();
    const payload = await request.json();

    const validation = validateSettings(payload);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.errors.join(", ") }, { status: 400 });
    }

    const {
      shop_name_gu,
      shop_name_en,
      tagline_gu,
      tagline_en,
      proprietor_gu,
      proprietor_en,
      address_gu,
      address_en,
      phone,
      upi_id,
      other_works,
    } = payload;

    // Check existing settings row
    const { data: existing } = await supabase
      .from("settings")
      .select("id")
      .limit(1)
      .maybeSingle();

    let result;
    if (existing?.id) {
      result = await supabase
        .from("settings")
        .update({
          shop_name_gu,
          shop_name_en: shop_name_en || null,
          tagline_gu: tagline_gu || null,
          tagline_en: tagline_en || null,
          proprietor_gu: proprietor_gu || null,
          proprietor_en: proprietor_en || null,
          address_gu: address_gu || null,
          address_en: address_en || null,
          phone: phone || null,
          upi_id: upi_id || null,
          other_works: Array.isArray(other_works) ? other_works : [],
        })
        .eq("id", existing.id)
        .select()
        .single();
    } else {
      result = await supabase
        .from("settings")
        .insert({
          shop_name_gu,
          shop_name_en: shop_name_en || null,
          tagline_gu: tagline_gu || null,
          tagline_en: tagline_en || null,
          proprietor_gu: proprietor_gu || null,
          proprietor_en: proprietor_en || null,
          address_gu: address_gu || null,
          address_en: address_en || null,
          phone: phone || null,
          upi_id: upi_id || null,
          other_works: Array.isArray(other_works) ? other_works : [],
        })
        .select()
        .single();
    }

    if (result.error) {
      return NextResponse.json({ error: result.error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, settings: result.data });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
