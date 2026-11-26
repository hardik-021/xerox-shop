/**
 * app/api/owner/services/route.js
 *
 * GET  /api/owner/services - List all services with categories, options, and fields.
 * POST /api/owner/services - Create a new service with options and fields.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { validateService } from "../../../../lib/service-schema.js";
import { DEFAULT_CATEGORIES } from "../../../../lib/catalog.js";

export async function GET() {
  try {
    const { supabase } = await requireOwner();

    // 1. Fetch categories
    const { data: categories, error: catError } = await supabase
      .from("service_categories")
      .select("*")
      .order("sort_order", { ascending: true });

    // 2. Fetch all services
    const { data: services, error: srvError } = await supabase
      .from("services")
      .select(`
        *,
        category:service_categories (id, slug, name_gu, name_en),
        options:service_options (*),
        fields:service_fields (*)
      `)
      .order("sort_order", { ascending: true });

    if (srvError || !services || services.length === 0) {
      // Return fallback catalog if database empty or unseeded
      const fallbackServices = [];
      DEFAULT_CATEGORIES.forEach((cat) => {
        cat.services.forEach((srv) => {
          fallbackServices.push({
            ...srv,
            category: { id: cat.id, slug: cat.slug, name_gu: cat.name_gu, name_en: cat.name_en },
            options: srv.options || [],
            fields: srv.fields || [],
            active: true,
          });
        });
      });

      return NextResponse.json({
        ok: true,
        services: fallbackServices,
        categories: categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      });
    }

    return NextResponse.json({
      ok: true,
      services: services || [],
      categories: categories || [],
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch services" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { supabase } = await requireOwner();
    const payload = await request.json();

    // 1. Validate payload using service-schema
    const validation = validateService(payload);
    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.errors.join(", ") },
        { status: 400 }
      );
    }

    const {
      name_gu,
      name_en,
      slug,
      category_id,
      description_gu,
      description_en,
      pricing_mode,
      pricing_config,
      payment_mode = "none",
      file_keep_hours = 24,
      success_message_gu,
      success_message_en,
      active = true,
      options = [],
      fields = [],
    } = payload;

    // Check slug uniqueness
    const { data: existing } = await supabase
      .from("services")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "A service with this slug already exists. Please choose a different slug." },
        { status: 400 }
      );
    }

    // Determine sort_order
    const { data: lastService } = await supabase
      .from("services")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const sortOrder = (lastService?.sort_order ?? 0) + 1;

    // Insert service
    const { data: newService, error: insertError } = await supabase
      .from("services")
      .insert({
        name_gu,
        name_en: name_en || null,
        slug,
        category_id: category_id || null,
        description_gu: description_gu || null,
        description_en: description_en || null,
        pricing_mode,
        pricing_config: pricing_config || {},
        payment_mode,
        file_keep_hours: parseInt(file_keep_hours, 10) || 24,
        success_message_gu: success_message_gu || null,
        success_message_en: success_message_en || null,
        sort_order: sortOrder,
        active: Boolean(active),
      })
      .select()
      .single();

    if (insertError || !newService) {
      return NextResponse.json(
        { error: insertError?.message || "Failed to create service" },
        { status: 500 }
      );
    }

    // Insert options if mode is per_unit_by_option
    if (pricing_mode === "per_unit_by_option" && Array.isArray(options) && options.length > 0) {
      const optionRows = options.map((opt, idx) => ({
        service_id: newService.id,
        name_gu: opt.name_gu,
        name_en: opt.name_en || null,
        image_path: opt.image_path || null,
        unit_price: parseFloat(opt.unit_price) || 0,
        price_is_from: Boolean(opt.price_is_from),
        sort_order: idx + 1,
        active: opt.active !== false,
      }));

      await supabase.from("service_options").insert(optionRows);
    }

    // Insert fields if any
    if (Array.isArray(fields) && fields.length > 0) {
      const fieldRows = fields.map((f, idx) => ({
        service_id: newService.id,
        key: f.key,
        label_gu: f.label_gu,
        label_en: f.label_en || null,
        type: f.type,
        required: Boolean(f.required),
        choices: f.type === "select" ? (f.choices || []) : null,
        file_accept: f.type === "file" ? (f.file_accept || "image_pdf") : null,
        file_max: f.type === "file" ? (parseInt(f.file_max, 10) || 1) : null,
        sort_order: idx + 1,
      }));

      await supabase.from("service_fields").insert(fieldRows);
    }

    return NextResponse.json({
      ok: true,
      id: newService.id,
      service: newService,
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
