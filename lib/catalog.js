/**
 * lib/catalog.js
 *
 * Data layer for customer-facing catalog pages.
 * Queries Supabase using createSupabaseServer(cookieStore) with SUPABASE_SECRET_KEY.
 * If Supabase is unconfigured, unreachable, or tables are empty, falls back gracefully
 * to the default seed catalog from PRD.md so the site remains functional.
 */
import { createSupabaseServer } from "./supabase-server.js";

// ── Default Seed Catalog Fallback ─────────────────────────────────────────────

export const DEFAULT_SETTINGS = {
  shop_name_gu: "ચામુંડા કોમ્પ્યુટર",
  shop_name_en: "Chamunda Computer",
  tagline_gu: "પ્રિન્ટમાં ગુણવત્તા... સેવામાં શ્રેષ્ઠતા...",
  tagline_en: "Quality in print... Excellence in service...",
  proprietor_gu: "સંજયભાઈ નોકમ",
  proprietor_en: "Sanjaybhai Nokam",
  address_gu: "રાછરડા, ગુજરાત",
  address_en: "Rachharda, Gujarat",
  phone: "9998481954",
  upi_id: "",
  other_works: [
    { gu: "બિલ બુક", en: "Bill books and receipt pads" },
    { gu: "લેટરપેડ", en: "Letterpads" },
    { gu: "સ્ટીકર પ્રિન્ટીંગ", en: "Stickers and labels" },
    { gu: "અન્ય તમામ પ્રિન્ટીંગ કામગીરી", en: "All other printing works" },
  ],
};

export const DEFAULT_CATEGORIES = [
  {
    id: "cat-1",
    slug: "xerox-photo",
    name_gu: "ઝેરોક્સ અને પાસપોર્ટ સાઈઝ ફોટો",
    name_en: "Xerox and passport size photo",
    description_gu: "ઝેરોક્સ કોપી, દસ્તાવેજ પ્રિન્ટ અને પાસપોર્ટ સાઈઝ ફોટો",
    description_en: "B&W / colour copies, document prints and passport photos",
    sort_order: 1,
    services: [
      {
        id: "srv-1",
        slug: "xerox",
        name_gu: "ઝેરોક્સ",
        name_en: "Xerox",
        description_gu: "PDF, JPG અથવા PNG અપલોડ કરો. રંગ, કદ, બાજુ અને નકલ પસંદ કરો.",
        description_en: "Upload PDF, JPG or PNG. Choose color, size, sides, and copies.",
        pricing_mode: "per_page_print",
        pricing_config: {
          color_single: 10,
          color_double: 15,
          bw_single: 2,
          bw_double: 3,
          sizes: [
            { name: "A4", multiplier: 1 },
            { name: "A3", multiplier: 1 },
          ],
        },
        payment_mode: "upi_or_cash",
        file_keep_hours: 24,
      },
      {
        id: "srv-2",
        slug: "passport-photo",
        name_gu: "પાસપોર્ટ સાઈઝ ફોટો",
        name_en: "Passport photo",
        description_gu: "ફોટો અપલોડ કરો અને જોઈતી સંખ્યા પસંદ કરો.",
        description_en: "Upload your photo and select required quantity.",
        pricing_mode: "pack_plus_extra",
        pricing_config: {
          base_qty: 8,
          base_price: 50,
          step_qty: 4,
          step_price: 30,
          max_qty: 40,
        },
        payment_mode: "upi_or_cash",
        file_keep_hours: 24,
      },
    ],
  },
  {
    id: "cat-2",
    slug: "cards",
    name_gu: "વેડિંગ અને શ્રદ્ધાંજલિ કાર્ડ",
    name_en: "Wedding and Shraddhanjali cards",
    description_gu: "લગ્ન કંકોત્રી, વાસ્તુ કાર્ડ અને શ્રદ્ધાંજલિ કાર્ડ પ્રિન્ટીંગ",
    description_en: "Wedding invitations, Vastu cards and Shraddhanjali cards",
    sort_order: 2,
    services: [
      {
        id: "srv-3",
        slug: "wedding-card",
        name_gu: "લગ્ન કંકોત્રી",
        name_en: "Wedding invitation",
        description_gu: "કદ પસંદ કરો, ડ્રાફ્ટ અપલોડ કરો અને વિગત ભરો.",
        description_en: "Choose a size, upload your draft details and quantity.",
        pricing_mode: "per_unit_by_option",
        pricing_config: { min_qty: 1, max_qty: 10000 },
        payment_mode: "none",
        file_keep_hours: 168,
        options: [
          { id: "opt-1", name_gu: "બુક પોસ્ટ", name_en: "Book post", unit_price: 4, price_is_from: false, sort_order: 1 },
          { id: "opt-2", name_gu: "વાસ્તુ કાર્ડ", name_en: "Vastu card", unit_price: 5, price_is_from: false, sort_order: 2 },
          { id: "opt-3", name_gu: "કવર કંકોત્રી", name_en: "Cover kankotri", unit_price: 10, price_is_from: true, sort_order: 3 },
        ],
        fields: [
          { key: "draft_files", label_gu: "ડ્રાફ્ટ વિગત (ફોટો/PDF)", label_en: "Draft details (Photo/PDF)", type: "file", required: true, file_accept: "image_pdf", file_max: 5 },
          { key: "card_count", label_gu: "કાર્ડની સંખ્યા", label_en: "Number of cards", type: "number", required: true },
        ],
      },
      {
        id: "srv-4",
        slug: "shraddhanjali-card",
        name_gu: "શ્રદ્ધાંજલિ કાર્ડ",
        name_en: "Shraddhanjali card",
        description_gu: "કદ પસંદ કરો, ડ્રાફ્ટ અપલોડ કરો અને વિગત ભરો.",
        description_en: "Choose paper thickness, upload details and card quantity.",
        pricing_mode: "per_unit_by_option",
        pricing_config: { min_qty: 1, max_qty: 10000 },
        payment_mode: "none",
        file_keep_hours: 168,
        options: [
          { id: "opt-4", name_gu: "સામાન્ય કાગળ", name_en: "Normal paper", unit_price: 1, price_is_from: false, sort_order: 1 },
          { id: "opt-5", name_gu: "પાતળો કાગળ", name_en: "Thin paper", unit_price: 2, price_is_from: false, sort_order: 2 },
        ],
        fields: [
          { key: "draft_files", label_gu: "ડ્રાફ્ટ વિગત (ફોટો/PDF)", label_en: "Draft details (Photo/PDF)", type: "file", required: true, file_accept: "image_pdf", file_max: 5 },
          { key: "card_count", label_gu: "કાર્ડની સંખ્યા", label_en: "Number of cards", type: "number", required: true },
        ],
      },
    ],
  },
  {
    id: "cat-3",
    slug: "print",
    name_gu: "બૅનર, વિઝિટિંગ કાર્ડ, પૅમ્ફ્લેટ",
    name_en: "Banner, visiting card, pamphlet",
    description_gu: "ફ્લેક્સ બૅનર, વિઝિટિંગ કાર્ડ અને જાહેરાત પૅમ્ફ્લેટ",
    description_en: "Flex banners, business visiting cards and promotional pamphlets",
    sort_order: 3,
    services: [
      {
        id: "srv-5",
        slug: "banner",
        name_gu: "બૅનર",
        name_en: "Banner",
        description_gu: "ડિઝાઇન અને વિગત મોકલો. માલિક સંપર્ક કરશે.",
        description_en: "Upload your design or photos and notes. Request only.",
        pricing_mode: "no_price",
        pricing_config: {},
        payment_mode: "none",
        file_keep_hours: 168,
        fields: [
          { key: "design_files", label_gu: "ડિઝાઇન અથવા ફોટો (મહત્તમ 3)", label_en: "Design or photos (up to 3)", type: "file", required: false, file_accept: "image_pdf", file_max: 3 },
          { key: "note", label_gu: "નોંધ અને માપ (સાઈઝ)", label_en: "Notes and dimensions", type: "textarea", required: false },
        ],
      },
      {
        id: "srv-6",
        slug: "visiting-card",
        name_gu: "વિઝિટિંગ કાર્ડ",
        name_en: "Visiting card",
        description_gu: "બિઝનેસ કાર્ડ ડિઝાઇન અને પ્રિન્ટીંગ વિગત મોકલો.",
        description_en: "Business card design and printing inquiry.",
        pricing_mode: "no_price",
        pricing_config: {},
        payment_mode: "none",
        file_keep_hours: 168,
        fields: [
          { key: "design_files", label_gu: "ડિઝાઇન અથવા લોગો (મહત્તમ 3)", label_en: "Design or logo (up to 3)", type: "file", required: false, file_accept: "image_pdf", file_max: 3 },
          { key: "note", label_gu: "વિગત (કાર્ડ જથ્થો અને વિગત)", label_en: "Details (quantity, paper finish, etc.)", type: "textarea", required: false },
        ],
      },
      {
        id: "srv-7",
        slug: "pamphlet",
        name_gu: "પૅમ્ફ્લેટ",
        name_en: "Pamphlet",
        description_gu: "જાહેરાત પત્રિકા અને પેમ્ફ્લેટ પ્રિન્ટીંગ.",
        description_en: "Flyer and promotional pamphlet printing.",
        pricing_mode: "no_price",
        pricing_config: {},
        payment_mode: "none",
        file_keep_hours: 168,
        fields: [
          { key: "design_files", label_gu: "ડિઝાઇન અથવા ડ્રાફ્ટ (મહત્તમ 3)", label_en: "Design or draft (up to 3)", type: "file", required: false, file_accept: "image_pdf", file_max: 3 },
          { key: "note", label_gu: "સાઈઝ અને જથ્થો", label_en: "Size, paper and quantity", type: "textarea", required: false },
        ],
      },
    ],
  },
];

// ── Public Fetch Helpers ──────────────────────────────────────────────────────

/**
 * Returns the shop settings.
 */
export async function getShopSettings(cookieStore) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
      return DEFAULT_SETTINGS;
    }
    const supabase = createSupabaseServer(cookieStore);
    const { data, error } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
    if (error || !data) return DEFAULT_SETTINGS;
    return data;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Returns all active service categories with their active services.
 */
export async function getServiceCategories(cookieStore) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
      return DEFAULT_CATEGORIES;
    }
    const supabase = createSupabaseServer(cookieStore);
    const { data: cats, error: catErr } = await supabase
      .from("service_categories")
      .select("*")
      .eq("active", true)
      .order("sort_order", { ascending: true });

    if (catErr || !cats || cats.length === 0) {
      return DEFAULT_CATEGORIES;
    }

    const { data: srvs, error: srvErr } = await supabase
      .from("services")
      .select("*")
      .eq("active", true)
      .order("sort_order", { ascending: true });

    if (srvErr || !srvs) return DEFAULT_CATEGORIES;

    return cats.map((cat) => ({
      ...cat,
      services: srvs.filter((s) => s.category_id === cat.id),
    }));
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

/**
 * Finds a category by its slug.
 */
export async function getCategoryBySlug(slug, cookieStore) {
  const categories = await getServiceCategories(cookieStore);
  return categories.find((c) => c.slug === slug) || null;
}

/**
 * Finds a service and all its options and custom fields by category and service slug.
 */
export async function getServiceDetail(categorySlug, serviceSlug, cookieStore) {
  const category = await getCategoryBySlug(categorySlug, cookieStore);
  if (!category) return null;

  const defaultCat = DEFAULT_CATEGORIES.find((c) => c.slug === categorySlug);
  const defaultSrv = defaultCat?.services.find((s) => s.slug === serviceSlug) || null;

  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
      return defaultSrv ? { ...defaultSrv, category } : null;
    }

    const supabase = createSupabaseServer(cookieStore);
    const { data: service, error: srvErr } = await supabase
      .from("services")
      .select("*")
      .eq("slug", serviceSlug)
      .eq("active", true)
      .maybeSingle();

    if (srvErr || !service) {
      return defaultSrv ? { ...defaultSrv, category } : null;
    }

    // Fetch options if per_unit_by_option
    let options = [];
    if (service.pricing_mode === "per_unit_by_option") {
      const { data: optRows } = await supabase
        .from("service_options")
        .select("*")
        .eq("service_id", service.id)
        .eq("active", true)
        .order("sort_order", { ascending: true });
      options = optRows && optRows.length > 0 ? optRows : (defaultSrv?.options || []);
    }

    // Fetch custom fields
    let fields = [];
    const { data: fieldRows } = await supabase
      .from("service_fields")
      .select("*")
      .eq("service_id", service.id)
      .order("sort_order", { ascending: true });
    fields = fieldRows && fieldRows.length > 0 ? fieldRows : (defaultSrv?.fields || []);

    return {
      ...service,
      category,
      options,
      fields,
    };
  } catch {
    return defaultSrv ? { ...defaultSrv, category } : null;
  }
}
