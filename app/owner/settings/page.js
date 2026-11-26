/**
 * app/owner/settings/page.js
 *
 * Owner Shop Settings:
 * Allows editing shop name, tagline, proprietor, address, phone, UPI ID, other works,
 * and billing products catalog (Phase 9A).
 */
import { cookies } from "next/headers";
import { getLocaleFromCookies, getTranslations } from "../../../lib/i18n.js";
import { getShopSettings } from "../../../lib/catalog.js";
import { createSupabaseServer } from "../../../lib/supabase-server.js";
import { DEFAULT_PRODUCTS } from "../../../lib/billing.js";
import SettingsEditor from "../../../components/owner/SettingsEditor.js";
import ProductsEditor from "../../../components/owner/ProductsEditor.js";

export const metadata = {
  title: "Settings — ચામુંડા કોમ્પ્યુટર",
};

export default async function OwnerSettingsPage() {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  const settings = await getShopSettings(cookieStore);

  let products = DEFAULT_PRODUCTS;
  try {
    const supabase = createSupabaseServer(cookieStore);
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });

    if (data && data.length > 0) {
      products = data.map((row) => ({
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
  } catch {
    // Fallback to DEFAULT_PRODUCTS
  }

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", paddingBottom: "40px" }}>
      <SettingsEditor
        initialSettings={settings}
        locale={locale}
        t={t}
      />

      <ProductsEditor
        initialProducts={products}
        locale={locale}
        t={t}
      />
    </div>
  );
}
