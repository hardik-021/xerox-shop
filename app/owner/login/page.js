/**
 * app/owner/login/page.js
 *
 * Owner login page. Uses Supabase Auth signInWithPassword.
 * If the user is already signed in, redirects to /owner.
 * After sign-in, checks the owners table before allowing access.
 * The owners table check happens in app/owner/layout.js and requireOwner().
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "../../../lib/supabase-server.js";
import { getLocaleFromCookies, getTranslations } from "../../../lib/i18n.js";
import LoginForm from "./LoginForm.js";

export const metadata = {
  title: "Owner login — ચામુંડા કોમ્પ્યુટર",
};

export default async function LoginPage({ searchParams }) {
  const cookieStore = await cookies();
  const supabase = createSupabaseServer(cookieStore);
  const locale = getLocaleFromCookies(cookieStore);
  const t = getTranslations(locale);

  // If already signed in, go straight to the owner dashboard.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    redirect("/owner");
  }

  // searchParams may carry ?error=not_authorised from requireOwner()
  const params = await searchParams;
  const errorKey = params?.error;

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "var(--color-desk)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
      }}
    >
      <div
        className="sheet"
        style={{
          width: "100%",
          maxWidth: "400px",
          padding: "32px 24px",
        }}
      >
        {/* Shop name — Hind Vadodara 700 for Gujarati, plain text */}
        <p
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "1rem",
            color: "var(--color-muted)",
            margin: "0 0 4px",
          }}
        >
          ચામુંડા કોમ્પ્યુટર
        </p>

        <h1
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "1.5rem",
            margin: "0 0 24px",
            color: "var(--color-toner)",
          }}
        >
          {t.login.heading}
        </h1>

        {/* Not-authorised error from redirect */}
        {errorKey === "not_authorised" && (
          <p
            role="alert"
            style={{
              color: "var(--color-error)",
              fontSize: "0.875rem",
              marginBottom: "16px",
              margin: "0 0 16px",
            }}
          >
            {t.login.errorNotOwner}
          </p>
        )}

        <LoginForm locale={locale} t={t} />
      </div>
    </div>
  );
}
