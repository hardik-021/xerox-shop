/**
 * app/owner/sales/page.js
 *
 * Owner Combined Sales & Revenue Page (Phase 9C).
 * Aggregates paid online orders and counter bill payments per Architecture.md and Design.md.
 */
import { cookies } from "next/headers";
import { getLocaleFromCookies, getTranslations } from "../../../lib/i18n.js";
import { createSupabaseServer } from "../../../lib/supabase-server.js";
import { aggregateCombinedSales } from "../../../lib/billing.js";
import SalesDashboard from "../../../components/owner/SalesDashboard.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sales & Revenue — ચામુંડા કોમ્પ્યુટર",
};

export default async function OwnerSalesPage() {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  let initialSalesData = {
    mode: "daily",
    prefix: `${year}-${month}`,
    points: [],
    totals: { online: 0, counter: 0, combined: 0, unpaidBalance: 0 },
    byMode: { cash: 0, upi: 0, bank: 0 },
  };

  try {
    const supabase = createSupabaseServer(cookieStore);

    // 1. Fetch paid online orders
    const { data: orders } = await supabase
      .from("orders")
      .select("id, token, total_price, payment_method, payment_status, paid_at, created_at")
      .eq("payment_status", "paid");

    // 2. Fetch counter bill payments
    const { data: payments } = await supabase
      .from("bill_payments")
      .select("id, bill_id, amount, mode, paid_at, created_at");

    // 3. Fetch bills for unpaid balance tracking
    const { data: bills } = await supabase
      .from("bills")
      .select("id, bill_no, customer_name, total_amount, paid_amount, balance_amount, status, created_at");

    initialSalesData = aggregateCombinedSales(orders || [], payments || [], bills || [], {
      mode: "daily",
      year,
      month,
    });
  } catch {
    // Fallback to empty aggregated data on DB error
  }

  return (
    <SalesDashboard
      initialSalesData={initialSalesData}
      locale={locale}
      t={t}
    />
  );
}
