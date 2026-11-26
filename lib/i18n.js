/**
 * lib/i18n.js
 *
 * Server helper: getTranslations(locale) — returns the messages object.
 * Client hook: useLocale() — reads locale from the cookie set by the language switch.
 *
 * Locale is stored in a cookie named "locale". Default is "gu" (Gujarati) for
 * the customer side. The owner side follows the same cookie.
 *
 * Usage (server component):
 *   const t = await getTranslations(locale);
 *   <p>{t.login.heading}</p>
 *
 * Usage (client component):
 *   const { locale, t, toggleLocale } = useLocale();
 */
import en from "../messages/en.js";
import gu from "../messages/gu.js";

const messages = { en, gu };

/**
 * Returns the messages object for the given locale.
 * Falls back to Gujarati if the locale is unknown.
 * @param {string} locale
 * @returns {object}
 */
export function getTranslations(locale) {
  return messages[locale] ?? messages.gu;
}

/**
 * Reads the locale from a cookies object (from next/headers or middleware).
 * Returns "gu" if unset or unknown.
 * @param {import("next/headers").ReadonlyRequestCookies} cookies
 * @returns {"gu" | "en"}
 */
export function getLocaleFromCookies(cookies) {
  const val = cookies.get("locale")?.value;
  return val === "en" ? "en" : "gu";
}
