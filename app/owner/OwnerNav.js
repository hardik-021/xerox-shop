"use client";

/**
 * app/owner/OwnerNav.js
 *
 * Client component: owner navigation.
 * Phone: horizontal strip at the top.
 * Desktop: fixed left column, 200px wide.
 *
 * Uses window.matchMedia for the responsive split so there is no layout
 * flash on hydration. The nav is always rendered; CSS controls the layout.
 *
 * Also renders the Log out button which calls the /api/owner/logout route.
 */
import { usePathname } from "next/navigation";

export default function OwnerNav({ locale, t }) {
  const pathname = usePathname();

  const links = [
    { href: "/owner", label: t.nav.orders },
    { href: "/owner/services", label: t.nav.services },
    { href: "/owner/billing", label: t.nav.billing },
    { href: "/owner/sales", label: t.nav.sales },
    { href: "/owner/settings", label: t.nav.settings },
  ];

  function isActive(href) {
    if (href === "/owner") return pathname === "/owner";
    return pathname.startsWith(href);
  }

  async function handleLogout() {
    await fetch("/api/owner/logout", { method: "POST" });
    window.location.href = "/owner/login";
  }

  return (
    <>
      {/*
       * Desktop left nav — hidden below md breakpoint via media query below.
       * Fixed position, full height.
       */}
      <style>{`
        @media (min-width: 768px) {
          #owner-nav-phone  { display: none !important; }
          #owner-nav-desk   { display: flex !important; }
          #owner-main       { margin-left: 200px; }
        }
        @media (max-width: 767px) {
          #owner-nav-desk   { display: none !important; }
          #owner-nav-phone  { display: flex !important; }
        }
      `}</style>

      {/* ── Desktop left column ── */}
      <nav
        id="owner-nav-desk"
        aria-label={locale === "gu" ? "માલિક નેવિગેશન" : "Owner navigation"}
        style={{
          display: "none", // overridden by media query above
          position: "fixed",
          top: 0,
          left: 0,
          width: "200px",
          height: "100dvh",
          background: "var(--color-sheet)",
          borderRight: "2px solid var(--color-toner)",
          flexDirection: "column",
          zIndex: 100,
          overflowY: "auto",
        }}
      >
        {/* Shop label */}
        <div
          style={{
            background: "var(--color-riso-yellow)",
            borderBottom: "2px solid var(--color-toner)",
            padding: "12px 16px",
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "0.875rem",
            lineHeight: 1.4,
          }}
        >
          ચામુંડા કોમ્પ્યુટર
        </div>

        {/* Nav links */}
        <ul
          style={{
            listStyle: "none",
            margin: 0,
            padding: "8px 0",
            flex: 1,
          }}
        >
          {links.map(({ href, label }) => (
            <li key={href}>
              <a
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                style={{
                  display: "block",
                  padding: "10px 16px",
                  fontFamily: "var(--font-body)",
                  fontWeight: isActive(href) ? 700 : 400,
                  fontSize: "0.9375rem",
                  color: "var(--color-toner)",
                  textDecoration: "none",
                  background: isActive(href)
                    ? "var(--color-riso-yellow)"
                    : "transparent",
                  borderLeft: isActive(href)
                    ? "4px solid var(--color-toner)"
                    : "4px solid transparent",
                }}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        {/* Log out */}
        <div
          style={{
            borderTop: "1px solid var(--color-toner)",
            padding: "12px 16px",
          }}
        >
          <button
            onClick={handleLogout}
            style={{
              display: "block",
              width: "100%",
              height: "40px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              background: "var(--color-sheet)",
              color: "var(--color-toner)",
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "0.875rem",
              cursor: "pointer",
            }}
          >
            {t.logout}
          </button>
        </div>
      </nav>

      {/* ── Phone top bar ── */}
      <nav
        id="owner-nav-phone"
        aria-label={locale === "gu" ? "માલિક નેવિગેશન" : "Owner navigation"}
        style={{
          display: "none", // overridden by media query above
          position: "sticky",
          top: 0,
          left: 0,
          right: 0,
          background: "var(--color-sheet)",
          borderBottom: "2px solid var(--color-toner)",
          overflowX: "auto",
          zIndex: 100,
          alignItems: "center",
          gap: 0,
        }}
      >
        {links.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "48px",
              padding: "0 14px",
              fontFamily: "var(--font-body)",
              fontWeight: isActive(href) ? 700 : 400,
              fontSize: "0.875rem",
              color: "var(--color-toner)",
              textDecoration: "none",
              borderBottom: isActive(href)
                ? "3px solid var(--color-toner)"
                : "3px solid transparent",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {label}
          </a>
        ))}

        {/* Log out — right end */}
        <button
          onClick={handleLogout}
          style={{
            display: "inline-flex",
            alignItems: "center",
            height: "48px",
            padding: "0 14px",
            marginLeft: "auto",
            border: "none",
            borderLeft: "1px solid var(--color-toner)",
            background: "transparent",
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "0.875rem",
            color: "var(--color-toner)",
            cursor: "pointer",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {t.logout}
        </button>
      </nav>
    </>
  );
}
