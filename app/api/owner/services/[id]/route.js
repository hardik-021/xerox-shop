/**
 * app/api/owner/services/[id]/route.js
 *
 * GET    /api/owner/services/[id] - Fetch single service details.
 * PUT    /api/owner/services/[id] - Update service, options, and fields.
 * DELETE /api/owner/services/[id] - Delete service.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../../lib/auth.js";
import { validateService } from "../../../../../lib/service-schema.js";

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const { supabase } = await requireOwner();

    const { data: service, error } = await supabase
      .from("services")
      .select(`
        *,
        category:service_categories (*),
        options:service_options (*),
        fields:service_fields (*)
      `)
      .eq("id", id)
      .maybeSingle();

    if (error || !service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, service });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const { supabase } = await requireOwner();
    const payload = await request.json();

    // 1. Validate payload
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

    // Check slug collision with any OTHER service
    if (slug) {
      const { data: existing } = await supabase
        .from("services")
        .select("id")
        .eq("slug", slug)
        .neq("id", id)
        .maybeSingle();

      if (existing) {
        return NextResponse.json(
          { error: "Another service already uses this slug" },
          { status: 400 }
        );
      }
    }

    // Update service record
    const { data: updatedService, error: updateError } = await supabase
      .from("services")
      .update({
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
        active: Boolean(active),
      })
      .eq("id", id)
      .select()
      .single();

    if (updateError || !updatedService) {
      return NextResponse.json(
        { error: updateError?.message || "Failed to update service" },
        { status: 500 }
      );
    }

    // Reconcile options
    await supabase.from("service_options").delete().eq("service_id", id);
    if (pricing_mode === "per_unit_by_option" && Array.isArray(options) && options.length > 0) {
      const optionRows = options.map((opt, idx) => ({
        service_id: id,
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

    // Reconcile fields
    await supabase.from("service_fields").delete().eq("service_id", id);
    if (Array.isArray(fields) && fields.length > 0) {
      const fieldRows = fields.map((f, idx) => ({
        service_id: id,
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

    return NextResponse.json({ ok: true, service: updatedService });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const { supabase } = await requireOwner();

    // Check if there are orders referencing this service
    const { count } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("service_id", id);

    if (count && count > 0) {
      // If orders exist, soft-deactivate to preserve past order associations
      await supabase.from("services").update({ active: false }).eq("id", id);
      return NextResponse.json({
        ok: true,
        deactivated: true,
        message: "Service deactivated because existing orders reference it.",
      });
    }

    // Otherwise safely delete
    await supabase.from("service_options").delete().eq("service_id", id);
    await supabase.from("service_fields").delete().eq("service_id", id);
    const { error: delError } = await supabase.from("services").delete().eq("id", id);

    if (delError) {
      return NextResponse.json({ error: delError.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
