/**
 * app/(customer)/layout.js
 *
 * Customer shell. Rendered for all pages outside /owner.
 * Reads locale from cookie and renders:
 *   - Full-width yellow shop name strip with lang switch + call button.
 *   - Page content below.
 */
import { cookies } from "next/headers";
import LangSwitch from "../../components/LangSwitch.js";
import RegistrationSnap from "../../components/RegistrationSnap.js";
import { getLocaleFromCookies, getTranslations } from "../../lib/i18n.js";

export default async function CustomerLayout({ children }) {
  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      {/* ── Shop name strip ── */}
      {/* Full-width yellow band, black outline below, left-aligned shop name */}
      <header
        style={{
          background: "var(--color-riso-yellow)",
          borderBottom: "2px solid var(--color-toner)",
          padding: "0 16px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          minHeight: "56px",
        }}
      >
        <div style={{ flex: 1 }}>
          <RegistrationSnap shopName={t.shopName} locale={locale} />
        </div>

        <nav
          aria-label={locale === "gu" ? "ભાષા અને સંપર્ક" : "Language and contact"}
          style={{ display: "flex", alignItems: "center", gap: "8px" }}
        >
          <LangSwitch currentLocale={locale} />

          <a
            href="tel:9998481954"
            aria-label={locale === "gu" ? "ફોન કરો" : "Call us"}
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "0.875rem",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              background: "var(--color-riso-blue)",
              color: "#fff",
              padding: "0 14px",
              height: "36px",
              display: "inline-flex",
              alignItems: "center",
              textDecoration: "none",
              minWidth: "44px",
              whiteSpace: "nowrap",
            }}
          >
            {t.call}
          </a>
        </nav>
      </header>

      {/* ── Page content ── */}
      <main style={{ flex: 1, padding: "24px 16px" }}>{children}</main>
    </div>
  );
}
