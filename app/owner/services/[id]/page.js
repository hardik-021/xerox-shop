/**
 * app/owner/services/[id]/page.js
 *
 * Owner Edit Service:
 * Loads service details with options and fields, and renders ServiceEditor.
 */
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getLocaleFromCookies, getTranslations } from "../../../../lib/i18n.js";
import { createSupabaseServer } from "../../../../lib/supabase-server.js";
import { DEFAULT_CATEGORIES } from "../../../../lib/catalog.js";
import ServiceEditor from "../../../../components/owner/ServiceEditor.js";

export const metadata = {
  title: "Edit Service — ચામુંડા કોમ્પ્યુટર",
};

export default async function EditServicePage({ params }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  let service = null;
  let categories = [];

  try {
    const supabase = createSupabaseServer(cookieStore);

    // Fetch categories
    const { data: catRows } = await supabase
      .from("service_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    categories = catRows && catRows.length > 0 ? catRows : DEFAULT_CATEGORIES;

    // Fetch service
    const { data: srvRow } = await supabase
      .from("services")
      .select(`
        *,
        category:service_categories (*),
        options:service_options (*),
        fields:service_fields (*)
      `)
      .eq("id", id)
      .maybeSingle();

    if (srvRow) {
      service = srvRow;
    } else {
      // Check fallback seed by id or slug
      for (const cat of DEFAULT_CATEGORIES) {
        const found = cat.services.find((s) => s.id === id || s.slug === id);
        if (found) {
          service = {
            ...found,
            category_id: cat.id,
            category: cat,
            options: found.options || [],
            fields: found.fields || [],
            active: true,
          };
          break;
        }
      }
    }
  } catch {
    for (const cat of DEFAULT_CATEGORIES) {
      const found = cat.services.find((s) => s.id === id || s.slug === id);
      if (found) {
        service = {
          ...found,
          category_id: cat.id,
          category: cat,
          options: found.options || [],
          fields: found.fields || [],
          active: true,
        };
        break;
      }
    }
  }

  if (!service) {
    notFound();
  }

  return (
    <ServiceEditor
      initialService={service}
      categories={categories}
      locale={locale}
      t={t}
    />
  );
}
