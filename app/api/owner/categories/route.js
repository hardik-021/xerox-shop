/**
 * app/api/owner/categories/route.js
 *
 * GET  /api/owner/categories - Fetch all service categories.
 * POST /api/owner/categories - Create a new service category.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { validateCategory } from "../../../../lib/service-schema.js";

export async function GET() {
  try {
    const { supabase } = await requireOwner();
    const { data: categories, error } = await supabase
      .from("service_categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, categories: categories || [] });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { supabase } = await requireOwner();
    const payload = await request.json();

    const validation = validateCategory(payload);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.errors.join(", ") }, { status: 400 });
    }

    const { name_gu, name_en, slug, description_gu, description_en } = payload;

    // Check slug collision
    const { data: existing } = await supabase
      .from("service_categories")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "A category with this slug already exists" },
        { status: 400 }
      );
    }

    // Determine sort_order
    const { data: lastCat } = await supabase
      .from("service_categories")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const sortOrder = (lastCat?.sort_order ?? 0) + 1;

    const { data: newCat, error: insertError } = await supabase
      .from("service_categories")
      .insert({
        name_gu,
        name_en: name_en || null,
        slug,
        description_gu: description_gu || null,
        description_en: description_en || null,
        sort_order: sortOrder,
        active: true,
      })
      .select()
      .single();

    if (insertError || !newCat) {
      return NextResponse.json(
        { error: insertError?.message || "Failed to create category" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, category: newCat });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
