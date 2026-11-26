/**
 * app/owner/services/new/page.js
 *
 * Owner New Service Builder.
 */
import { cookies } from "next/headers";
import { getLocaleFromCookies, getTranslations } from "../../../../lib/i18n.js";
import { createSupabaseServer } from "../../../../lib/supabase-server.js";
import { DEFAULT_CATEGORIES } from "../../../../lib/catalog.js";
import ServiceEditor from "../../../../components/owner/ServiceEditor.js";

export const metadata = {
  title: "New Service — ચામુંડા કોમ્પ્યુટર",
};

export default async function NewServicePage() {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  let categories = [];

  try {
    const supabase = createSupabaseServer(cookieStore);
    const { data: catRows } = await supabase
      .from("service_categories")
      .select("*")
      .order("sort_order", { ascending: true });

    categories = catRows && catRows.length > 0 ? catRows : DEFAULT_CATEGORIES;
  } catch {
    categories = DEFAULT_CATEGORIES;
  }

  return (
    <ServiceEditor
      initialService={null}
      categories={categories}
      locale={locale}
      t={t}
    />
  );
}
