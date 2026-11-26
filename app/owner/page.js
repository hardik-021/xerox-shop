/**
 * app/owner/page.js
 *
 * Owner orders dashboard (Phase 6).
 * Shows live queue of all orders and requests, divided into Online and Cash.
 */
import { cookies } from "next/headers";
import { requireOwner } from "../../lib/auth.js";
import { getLocaleFromCookies, getTranslations } from "../../lib/i18n.js";
import OwnerDashboardClient from "../../components/owner/OwnerDashboardClient.js";

export const dynamic = "force-dynamic";

export default async function OwnerDashboardPage() {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  let initialOrders = [];

  try {
    const { supabase } = await requireOwner();
    const { data: orders, error } = await supabase
      .from("orders")
      .select(`
        *,
        files:order_files (*)
      `)
      .order("created_at", { ascending: false })
      .limit(100);

    if (!error && orders) {
      initialOrders = orders;
    }
  } catch {
    // If Supabase connection fails or local testing without credentials, empty array fallback
  }

  return (
    <div>
      <OwnerDashboardClient
        initialOrders={initialOrders}
        locale={locale}
        t={t}
      />
    </div>
  );
}
