/**
 * app/owner/services/page.js
 *
 * Owner Services Dashboard:
 * Lists all services, allows reordering, show/hide toggling,
 * editing, and creating new services or groups.
 */
import { cookies } from "next/headers";
import { getLocaleFromCookies, getTranslations } from "../../../lib/i18n.js";
import { createSupabaseServer } from "../../../lib/supabase-server.js";
import { DEFAULT_CATEGORIES } from "../../../lib/catalog.js";
import ServicesListClient from "../../../components/owner/ServicesListClient.js";

export const metadata = {
  title: "Services & Catalog — ચામુંડા કોમ્પ્યુટર",
};

export default async function OwnerServicesPage() {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  let services = [];
  let categories = [];

  try {
    const supabase = createSupabaseServer(cookieStore);

    // Fetch categories
    const { data: catRows } = await supabase
      .from("service_categories")
      .select("*")
      .order("sort_order", { ascending: true });

    // Fetch services
    const { data: srvRows } = await supabase
      .from("services")
      .select(`
        *,
        category:service_categories (*),
        options:service_options (*),
        fields:service_fields (*)
      `)
      .order("sort_order", { ascending: true });

    if (srvRows && srvRows.length > 0) {
      services = srvRows;
      categories = catRows || [];
    } else {
      // Fallback seed catalog
      DEFAULT_CATEGORIES.forEach((cat) => {
        cat.services.forEach((s) => {
          services.push({
            ...s,
            category: { id: cat.id, slug: cat.slug, name_gu: cat.name_gu, name_en: cat.name_en },
            active: true,
          });
        });
      });
      categories = catRows && catRows.length > 0 ? catRows : DEFAULT_CATEGORIES;
    }
  } catch {
    // If database unavailable, use seed catalog
    DEFAULT_CATEGORIES.forEach((cat) => {
      cat.services.forEach((s) => {
        services.push({
          ...s,
          category: { id: cat.id, slug: cat.slug, name_gu: cat.name_gu, name_en: cat.name_en },
          active: true,
        });
      });
    });
    categories = DEFAULT_CATEGORIES;
  }

  return (
    <ServicesListClient
      initialServices={services}
      categories={categories}
      locale={locale}
      t={t}
    />
  );
}
