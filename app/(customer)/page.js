/**
 * app/(customer)/page.js
 *
 * Customer home page per PRD.md and Design.md:
 * - Shop signboard: tagline and big Call button.
 * - Three service group rows on a white sheet, separated by thick black rules (first row taller).
 * - Other works written like a painted rate board + three promises on one line as plain bold words.
 * - About and contact: one sheet (proprietor, location, phone on left; contact form on right).
 */
import { cookies } from "next/headers";
import Link from "next/link";
import { getLocaleFromCookies, getTranslations } from "../../lib/i18n.js";
import { getServiceCategories, getShopSettings } from "../../lib/catalog.js";
import { getGroupMark } from "../../components/DrawnMarks.js";
import ContactForm from "../../components/ContactForm.js";

export default async function CustomerHomePage() {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  const [categories, settings] = await Promise.all([
    getServiceCategories(cookieStore),
    getShopSettings(cookieStore),
  ]);

  const tagline = locale === "gu" ? settings.tagline_gu : settings.tagline_en || settings.tagline_gu;
  const proprietor = locale === "gu" ? settings.proprietor_gu : settings.proprietor_en || settings.proprietor_gu;
  const address = locale === "gu" ? settings.address_gu : settings.address_en || settings.address_gu;
  const otherWorks = settings.other_works || [];

  return (
    <div style={{ maxWidth: "860px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* ── Signboard Strip Subheader ── */}
      <section
        className="sheet"
        style={{
          backgroundColor: "var(--color-sheet)",
          padding: "20px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
        }}
      >
        <div style={{ flex: 1, minWidth: "260px" }}>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "1.25rem",
              margin: 0,
              color: "var(--color-toner)",
              lineHeight: locale === "gu" ? 1.6 : 1.4,
            }}
          >
            {tagline}
          </p>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: "0.875rem",
              color: "var(--color-muted)",
            }}
          >
            {t.home.heroSub}
          </p>
        </div>

        <div>
          <a
            href="tel:9998481954"
            className="hard-shadow"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              height: "48px",
              padding: "0 22px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor: "var(--color-riso-blue)",
              color: "#FFFFFF",
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "1rem",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            ☎ 9998481954 ({t.call})
          </a>
        </div>
      </section>

      {/* ── Three Service Group Rows ── */}
      <section aria-labelledby="services-heading">
        <h2 id="services-heading" style={{ fontSize: "1.125rem", fontWeight: 700, marginBottom: "8px" }}>
          {t.home.serviceGroupsTitle}
        </h2>
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            overflow: "hidden",
          }}
        >
          {categories.map((cat, idx) => {
            const catName = locale === "gu" ? cat.name_gu : cat.name_en || cat.name_gu;
            const catDesc = locale === "gu" ? cat.description_gu : cat.description_en || cat.description_gu;
            const isFirst = idx === 0;
            const isLast = idx === categories.length - 1;

            return (
              <div
                key={cat.id || cat.slug}
                style={{
                  borderBottom: isLast ? "none" : "3px solid var(--color-toner)",
                  padding: isFirst ? "28px 24px" : "20px 24px",
                  backgroundColor: "var(--color-sheet)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
                  <div style={{ flex: 1 }}>
                    <Link
                      href={`/services/${cat.slug}`}
                      style={{
                        textDecoration: "none",
                        color: "inherit",
                      }}
                    >
                      <h3
                        style={{
                          fontFamily: locale === "gu" ? "var(--font-body)" : "var(--font-display)",
                          fontWeight: 700,
                          fontSize: isFirst ? "1.625rem" : "1.375rem",
                          margin: "0 0 6px",
                          color: "var(--color-toner)",
                          lineHeight: 1.25,
                        }}
                      >
                        {catName}
                      </h3>
                    </Link>

                    <p style={{ margin: "0 0 12px", color: "var(--color-muted)", fontSize: "0.9375rem" }}>
                      {catDesc}
                    </p>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
                      {cat.services?.map((srv) => (
                        <Link
                          key={srv.id || srv.slug}
                          href={`/services/${cat.slug}/${srv.slug}`}
                          style={{
                            fontFamily: "var(--font-body)",
                            fontWeight: 700,
                            fontSize: "0.875rem",
                            color: "var(--color-riso-blue)",
                            textDecoration: "underline",
                          }}
                        >
                          {locale === "gu" ? srv.name_gu : srv.name_en || srv.name_gu}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div style={{ flexShrink: 0, marginTop: "4px" }}>
                    {getGroupMark(cat.slug, isFirst ? 52 : 44)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Other Works & Three Promises ── */}
      <section aria-labelledby="other-works-heading">
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            padding: "24px",
          }}
        >
          <div style={{ borderBottom: "2px solid var(--color-toner)", paddingBottom: "10px", marginBottom: "16px" }}>
            <h2 id="other-works-heading" style={{ margin: 0, fontSize: "1.25rem", fontWeight: 700 }}>
              {t.home.otherWorksTitle}
            </h2>
            <p style={{ margin: "4px 0 0", color: "var(--color-muted)", fontSize: "0.875rem" }}>
              {t.home.otherWorksSub}
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
              marginBottom: "20px",
            }}
          >
            {otherWorks.map((work, idx) => (
              <div
                key={idx}
                style={{
                  border: "1.5px solid var(--color-toner)",
                  padding: "12px 14px",
                  backgroundColor: "var(--color-desk)",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                }}
              >
                {locale === "gu" ? work.gu : work.en || work.gu}
              </div>
            ))}
          </div>

          <div
            style={{
              borderTop: "2px solid var(--color-toner)",
              paddingTop: "16px",
              display: "flex",
              flexWrap: "wrap",
              gap: "24px",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", color: "var(--color-toner)" }}>
              {t.home.promises.quality}
            </span>
            <span style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", color: "var(--color-toner)" }}>
              {t.home.promises.speed}
            </span>
            <span style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", color: "var(--color-toner)" }}>
              {t.home.promises.rates}
            </span>
          </div>
        </div>
      </section>

      {/* ── About and Contact Form (One Sheet) ── */}
      <section aria-labelledby="about-contact-heading">
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            padding: "24px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "28px",
            }}
          >
            {/* Left: About Us */}
            <div>
              <h2 id="about-contact-heading" style={{ margin: "0 0 8px", fontSize: "1.25rem", fontWeight: 700 }}>
                {t.home.aboutTitle}
              </h2>
              <p style={{ margin: "0 0 16px", color: "var(--color-muted)", fontSize: "0.9375rem", lineHeight: 1.6 }}>
                {t.home.aboutText}
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.875rem" }}>
                <div>
                  <span style={{ color: "var(--color-muted)", display: "block", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>
                    {t.home.proprietor}
                  </span>
                  <span style={{ fontWeight: 700 }}>{proprietor}</span>
                </div>

                <div>
                  <span style={{ color: "var(--color-muted)", display: "block", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>
                    {t.home.location}
                  </span>
                  <span style={{ fontWeight: 700 }}>{address}</span>
                </div>

                <div>
                  <span style={{ color: "var(--color-muted)", display: "block", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>
                    {t.home.phoneWhatsApp}
                  </span>
                  <a href="tel:9998481954" style={{ fontWeight: 700, color: "var(--color-riso-blue)", textDecoration: "underline" }}>
                    9998481954
                  </a>
                </div>
              </div>
            </div>

            {/* Right: Contact Form */}
            <div
              style={{
                borderLeft: "2px solid var(--color-toner)",
                paddingLeft: "24px",
              }}
            >
              <h3 style={{ margin: "0 0 4px", fontSize: "1.125rem", fontWeight: 700 }}>
                {t.home.contactTitle}
              </h3>
              <p style={{ margin: "0 0 16px", color: "var(--color-muted)", fontSize: "0.8125rem" }}>
                {t.home.contactSub}
              </p>

              <ContactForm locale={locale} t={t} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
