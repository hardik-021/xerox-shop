/**
 * app/api/orders/route.js
 *
 * POST /api/orders
 * Creates an order or request submission.
 * Enforces:
 * - Rate limit: 10 submissions per hour per IP (11th is rejected with 429).
 * - Honeypot field (hp_field must be empty).
 * - Server rebuilds every price from database catalog (ignores client-sent prices).
 * - Links uploaded files and sets delete_after = created_at + service.file_keep_hours.
 * - Generates unique 6-character order token (e.g. "K7P2QX").
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { checkRateLimit, getClientIp } from "../../../lib/rate-limit.js";
import { validateOrderSubmission, generateOrderToken } from "../../../lib/order-validate.js";
import { getServiceDetail, DEFAULT_CATEGORIES } from "../../../lib/catalog.js";
import { createSupabaseServer, hasSupabaseConfig } from "../../../lib/supabase-server.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(val) {
  return typeof val === "string" && UUID_REGEX.test(val);
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rateCheck = await checkRateLimit(`order:${ip}`, 10, 3600000);

    // 11th submission in an hour from one IP is refused per Phase 4 requirements
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait before submitting again." },
        { status: 429 }
      );
    }

    const payload = await request.json();

    // Honeypot check
    if (payload.hp_field) {
      return NextResponse.json({ error: "Spam detected" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const serviceSlug = payload.service_slug;
    const categorySlug = payload.category_slug;

    let service = null;
    let options = [];

    if (serviceSlug) {
      service = await getServiceDetail(categorySlug, serviceSlug, cookieStore);
      options = service?.options || [];
    } else if (payload.is_contact) {
      // Contact form submission
      service = {
        id: null,
        slug: "contact",
        name_gu: "સંપર્ક વિનંતી",
        name_en: "Contact inquiry",
        pricing_mode: "no_price",
        pricing_config: {},
        payment_mode: "none",
        file_keep_hours: 168,
      };
    } else {
      // Find matching default service
      for (const cat of DEFAULT_CATEGORIES) {
        const found = cat.services.find((s) => s.slug === payload.service_id || s.id === payload.service_id);
        if (found) {
          service = found;
          options = found.options || [];
          break;
        }
      }
    }

    if (!service) {
      return NextResponse.json({ error: "Invalid service selected" }, { status: 400 });
    }

    // Server-side validation and price recalculation
    const validation = validateOrderSubmission(payload, service, options);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.errors[0] }, { status: 400 });
    }

    const token = generateOrderToken();
    const orderRecord = {
      ...validation.validatedOrder,
      token,
      created_at: new Date().toISOString(),
    };

    let savedOrderId = null;

    if (hasSupabaseConfig()) {
      const supabase = createSupabaseServer(cookieStore);

      // Ensure service_id is a valid UUID if DB services table exists
      let dbServiceId = isUuid(orderRecord.service_id) ? orderRecord.service_id : null;
      if (!dbServiceId && serviceSlug) {
        const { data: srvRow } = await supabase
          .from("services")
          .select("id")
          .eq("slug", serviceSlug)
          .maybeSingle();
        if (srvRow?.id) {
          dbServiceId = srvRow.id;
        }
      }

      const dbOptionId = isUuid(orderRecord.option_id) ? orderRecord.option_id : null;

      const { data: dbOrder, error: insErr } = await supabase
        .from("orders")
        .insert({
          token,
          service_id: dbServiceId,
          service_name_gu: orderRecord.service_name_gu,
          service_name_en: orderRecord.service_name_en,
          customer_name: orderRecord.customer_name,
          phone: orderRecord.phone,
          option_id: dbOptionId,
          option_name_gu: orderRecord.option_name_gu,
          option_name_en: orderRecord.option_name_en,
          quantity: orderRecord.quantity,
          print_options: orderRecord.print_options,
          answers: orderRecord.answers,
          total_price: orderRecord.total_price,
          price_is_estimate: orderRecord.price_is_estimate,
          payment_method: orderRecord.payment_method,
          payment_status: orderRecord.payment_status,
          status: orderRecord.status,
          created_at: orderRecord.created_at,
        })
        .select("id")
        .single();

      if (insErr) {
        return NextResponse.json(
          { error: `Failed to save order: ${insErr.message}` },
          { status: 500 }
        );
      }

      if (dbOrder) {
        savedOrderId = dbOrder.id;

        // Attach valid UUID file records to this order and set service-specific keep hours
        const validFileIds = Array.isArray(payload.file_ids)
          ? payload.file_ids.filter(isUuid)
          : [];

        if (validFileIds.length > 0) {
          const keepHours = service.file_keep_hours || 24;
          const deleteAfter = new Date(Date.now() + keepHours * 3600 * 1000).toISOString();
          const fileUpdates = {
            order_id: savedOrderId,
            delete_after: deleteAfter,
          };
          if (orderRecord.print_options?.page_count) {
            fileUpdates.page_count = Number(orderRecord.print_options.page_count) || 1;
          }

          await supabase
            .from("order_files")
            .update(fileUpdates)
            .in("id", validFileIds);
        }
      }
    }

    return NextResponse.json({
      ok: true,
      token,
      is_request: orderRecord.payment_status === "not_required",
      total_price: orderRecord.total_price,
      price_is_estimate: orderRecord.price_is_estimate,
      customer_name: orderRecord.customer_name,
      phone: orderRecord.phone,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to place order. Please try again." },
      { status: 500 }
    );
  }
}
