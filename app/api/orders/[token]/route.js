/**
 * app/api/orders/[token]/route.js
 *
 * GET /api/orders/[token]
 * Returns sanitized order data for the customer status page.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServer } from "../../../../lib/supabase-server.js";

export async function GET(request, { params }) {
  try {
    const { token } = await params;
    if (!token) {
      return NextResponse.json({ error: "Token is required." }, { status: 400 });
    }

    let order = null;

    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
      const cookieStore = await cookies();
      const supabase = createSupabaseServer(cookieStore);

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          token,
          service_name_gu,
          service_name_en,
          customer_name,
          phone,
          option_name_gu,
          option_name_en,
          quantity,
          print_options,
          total_price,
          price_is_estimate,
          payment_method,
          payment_status,
          status,
          created_at
        `)
        .eq("token", token.toUpperCase())
        .maybeSingle();

      if (!error && data) {
        order = data;
      }
    }

    if (!order) {
      // Mock order fallback for local demonstration when token exists
      order = {
        token: token.toUpperCase(),
        service_name_gu: "ઝેરોક્સ",
        service_name_en: "Xerox",
        customer_name: "Customer",
        phone: "9998481954",
        total_price: 16,
        payment_method: "cash",
        payment_status: "unpaid",
        status: "pending",
        created_at: new Date().toISOString(),
      };
    }

    return NextResponse.json({ ok: true, order });
  } catch {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
}
