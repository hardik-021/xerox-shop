/**
 * app/owner/layout.js
 *
 * Owner shell. Wraps all /owner/* pages.
 * Calls requireOwner() — if not signed in or not in the owners table,
 * redirects to the login page.
 *
 * Excludes /owner/login from the auth check and shell layout.
 */
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { requireOwner } from "../../lib/auth.js";
import { getLocaleFromCookies, getTranslations } from "../../lib/i18n.js";
import OwnerNav from "./OwnerNav.js";

export const metadata = {
  title: "Owner — ચામુંડા કોમ્પ્યુટર",
};

export default async function OwnerLayout({ children }) {
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") || "";

  // If on login page, render the login page without auth check or owner shell
  if (pathname === "/owner/login" || pathname.startsWith("/owner/login")) {
    return <>{children}</>;
  }

  try {
    await requireOwner();
  } catch (err) {
    redirect(err.redirectTo ?? "/owner/login");
  }

  const cookieStore = await cookies();
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        background: "var(--color-desk)",
      }}
    >
      {/* ── Top bar (phone) / Left nav (desktop) ── */}
      <OwnerNav locale={locale} t={t} />

      {/* ── Main content ── */}
      <div
        style={{
          flex: 1,
          padding: "24px 16px",
        }}
        id="owner-main"
      >
        {children}
      </div>
    </div>
  );
}
