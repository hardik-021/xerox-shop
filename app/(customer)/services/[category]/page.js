/**
 * app/(customer)/services/[category]/page.js
 *
 * Group page: lists all services in the chosen category.
 */
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryBySlug } from "../../../../lib/catalog.js";
import { getLocaleFromCookies, getTranslations } from "../../../../lib/i18n.js";
import { getGroupMark } from "../../../../components/DrawnMarks.js";

export default async function CategoryPage({ params }) {
  const { category: categorySlug } = await params;
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  const category = await getCategoryBySlug(categorySlug, cookieStore);
  if (!category) {
    notFound();
  }

  const catName = locale === "gu" ? category.name_gu : category.name_en || category.name_gu;
  const catDesc = locale === "gu" ? category.description_gu : category.description_en || category.description_gu;
  const services = category.services || [];

  return (
    <div style={{ maxWidth: "860px", margin: "0 auto" }}>
      {/* Back to Home Link */}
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

      {/* Category Header Sheet */}
      <div
        className="sheet"
        style={{
          backgroundColor: "var(--color-sheet)",
          padding: "24px",
          marginBottom: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
        }}
      >
        <div>
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "var(--color-muted)",
            }}
          >
            {t.home.serviceGroupsTitle}
          </span>
          <h1
            style={{
              fontFamily: locale === "gu" ? "var(--font-body)" : "var(--font-display)",
              fontWeight: 700,
              fontSize: "1.75rem",
              margin: "4px 0 8px",
              color: "var(--color-toner)",
            }}
          >
            {catName}
          </h1>
          <p style={{ margin: 0, color: "var(--color-muted)", fontSize: "0.9375rem" }}>
            {catDesc}
          </p>
        </div>

        <div style={{ flexShrink: 0 }}>
          {getGroupMark(category.slug, 56)}
        </div>
      </div>

      {/* Service List Rows */}
      <div
        className="sheet"
        style={{
          backgroundColor: "var(--color-sheet)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "14px 20px",
            backgroundColor: "var(--color-desk)",
            borderBottom: "2px solid var(--color-toner)",
            fontWeight: 700,
            fontSize: "0.875rem",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {t.home.allServicesInGroup}
        </div>

        {services.map((srv, idx) => {
          const srvName = locale === "gu" ? srv.name_gu : srv.name_en || srv.name_gu;
          const srvDesc = locale === "gu" ? srv.description_gu : srv.description_en || srv.description_gu;
          const isLast = idx === services.length - 1;

          return (
            <Link
              key={srv.id || srv.slug}
              href={`/services/${category.slug}/${srv.slug}`}
              style={{
                display: "block",
                padding: "20px",
                borderBottom: isLast ? "none" : "2px solid var(--color-toner)",
                textDecoration: "none",
                color: "inherit",
                backgroundColor: "var(--color-sheet)",
                transition: "background var(--t-fast) ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h2
                    style={{
                      margin: "0 0 6px",
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: "var(--color-toner)",
                    }}
                  >
                    {srvName}
                  </h2>
                  <p style={{ margin: 0, color: "var(--color-muted)", fontSize: "0.875rem", maxWidth: "600px" }}>
                    {srvDesc}
                  </p>
                </div>

                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "6px 14px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    background: "var(--color-sheet)",
                    fontWeight: 700,
                    fontSize: "0.875rem",
                    color: "var(--color-riso-blue)",
                    whiteSpace: "nowrap",
                    marginLeft: "16px",
                  }}
                >
                  {t.home.viewService}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
