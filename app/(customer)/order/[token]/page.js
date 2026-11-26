/**
 * app/(customer)/order/[token]/page.js
 *
 * Customer order status page for paid orders (Xerox, passport photo).
 * Displays:
 * - Order slip with big Shrikhand token and Cash stamp.
 * - 4-step status sequence tracker.
 */
import { cookies } from "next/headers";
import Link from "next/link";
import OrderStatusClient from "../../../../components/OrderStatusClient.js";
import { getLocaleFromCookies, getTranslations } from "../../../../lib/i18n.js";
import { createSupabaseServer } from "../../../../lib/supabase-server.js";

export default async function OrderStatusPage({ params }) {
  const { token } = await params;
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  let order = null;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
    const supabase = createSupabaseServer(cookieStore);
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("token", token?.toUpperCase())
      .maybeSingle();

    if (data) order = data;
  }

  if (!order) {
    order = {
      token: token?.toUpperCase() || "DEMO01",
      service_name_gu: "ઝેરોક્સ",
      service_name_en: "Xerox",
      customer_name: "Customer",
      total_price: 16,
      payment_method: "cash",
      payment_status: "unpaid",
      status: "pending",
      created_at: new Date().toISOString(),
    };
  }

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto" }}>
      {/* Back to Home */}
      <div style={{ marginBottom: "16px" }}>
        <Link
          href="/"
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "0.875rem",
            color: "var(--color-toner)",
            textDecoration: "underline",
          }}
        >
          ← {t.service.backToHome}
        </Link>
      </div>

      <OrderStatusClient initialOrder={order} locale={locale} />
    </div>
  );
}
