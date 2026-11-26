/**
 * app/owner/billing/page.js
 *
 * Owner Billing Desk (Phase 9A & 9B).
 * Renders New Bill desk and Bills List with live calculations,
 * product chips, status updates, payments, and clean printable bill.
 */
import { cookies } from "next/headers";
import { getLocaleFromCookies, getTranslations } from "../../../lib/i18n.js";
import { getShopSettings } from "../../../lib/catalog.js";
import { createSupabaseServer } from "../../../lib/supabase-server.js";
import { DEFAULT_PRODUCTS } from "../../../lib/billing.js";
import BillingDeskForm from "../../../components/owner/BillingDeskForm.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Billing Desk — ચામુંડા કોમ્પ્યુટર",
};

export default async function OwnerBillingPage() {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  const settings = await getShopSettings(cookieStore);

  let products = DEFAULT_PRODUCTS;
  let bills = [];

  try {
    const supabase = createSupabaseServer(cookieStore);

    // Fetch products
    const { data: prodData } = await supabase
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });

    if (prodData && prodData.length > 0) {
      products = prodData.map((row) => ({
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
    }

    // Fetch bills with items and payments
    const { data: billsData } = await supabase
      .from("bills")
      .select(`
        *,
        items:bill_items (*),
        payments:bill_payments (*)
      `)
      .order("created_at", { ascending: false })
      .limit(150);

    if (billsData) {
      bills = billsData;
    }
  } catch {
    // Fallback to defaults
  }

  return (
    <BillingDeskForm
      initialProducts={products}
      initialBills={bills}
      shopSettings={settings}
      locale={locale}
      t={t}
    />
  );
}
