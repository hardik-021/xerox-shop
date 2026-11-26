/**
 * app/(customer)/services/[category]/[service]/page.js
 *
 * Generic service page that loads the service definition and delegates
 * rendering to one of the four pricing mode renderers:
 * - per_page_print    (Xerox)
 * - pack_plus_extra   (Passport photo)
 * - per_unit_by_option (Wedding invitation, Shraddhanjali card)
 * - no_price          (Banner, Visiting card, Pamphlet)
 */
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getServiceDetail } from "../../../../../lib/catalog.js";
import { getLocaleFromCookies, getTranslations } from "../../../../../lib/i18n.js";

import PerPagePrintRenderer from "../../../../../components/renderers/PerPagePrintRenderer.js";
import PackPlusExtraRenderer from "../../../../../components/renderers/PackPlusExtraRenderer.js";
import PerUnitByOptionRenderer from "../../../../../components/renderers/PerUnitByOptionRenderer.js";
import NoPriceRenderer from "../../../../../components/renderers/NoPriceRenderer.js";

export default async function ServicePage({ params }) {
  const { category: categorySlug, service: serviceSlug } = await params;
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  const service = await getServiceDetail(categorySlug, serviceSlug, cookieStore);
  if (!service) {
    notFound();
  }

  function renderMode() {
    switch (service.pricing_mode) {
      case "per_page_print":
        return <PerPagePrintRenderer service={service} locale={locale} t={t} />;
      case "pack_plus_extra":
        return <PackPlusExtraRenderer service={service} locale={locale} t={t} />;
      case "per_unit_by_option":
        return <PerUnitByOptionRenderer service={service} locale={locale} t={t} />;
      case "no_price":
      default:
        return <NoPriceRenderer service={service} locale={locale} t={t} />;
    }
  }

  return (
    <div style={{ maxWidth: "860px", margin: "0 auto" }}>
      {/* Navigation Breadcrumb */}
      <nav aria-label="Breadcrumb" style={{ marginBottom: "16px", display: "flex", gap: "8px", fontSize: "0.875rem", fontWeight: 700 }}>
        <Link href="/" style={{ color: "var(--color-toner)", textDecoration: "underline" }}>
          {t.service.backToHome}
        </Link>
        <span style={{ color: "var(--color-muted)" }}>/</span>
        <Link href={`/services/${categorySlug}`} style={{ color: "var(--color-toner)", textDecoration: "underline" }}>
          {locale === "gu" ? service.category?.name_gu : service.category?.name_en || service.category?.name_gu}
        </Link>
      </nav>

      {/* Render pricing mode specific screen */}
      {renderMode()}
    </div>
  );
}
