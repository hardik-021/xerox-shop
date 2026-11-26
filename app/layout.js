import { Hind_Vadodara, Shrikhand } from "next/font/google";
import "./globals.css";

/*
 * Hind Vadodara: body, labels, buttons, tables, forms, bills.
 * Covers Gujarati and Latin scripts. Weights 400, 500, 700.
 *
 * Shrikhand: display only. Used for shop name, page titles (customer side),
 * order token, price total on slip. Covers Latin + Devanagari.
 *
 * IMPORTANT — Shrikhand Gujarati note:
 * Shrikhand on Google Fonts covers Latin and Devanagari (Hindi) but does
 * NOT include Gujarati script glyphs. When Gujarati text is set in
 * Shrikhand the browser falls back to the system font (usually Noto Sans
 * Gujarati or similar), breaking the display-font look entirely.
 * Decision documented at the bottom of this file. See the note below.
 */

const hindVadodara = Hind_Vadodara({
  subsets: ["gujarati", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-hind-vadodara",
  display: "swap",
});

const shrikhand = Shrikhand({
  subsets: ["latin"],       // latin only — Gujarati subset does not exist in this font
  weight: ["400"],          // Shrikhand has only one weight
  variable: "--font-shrikhand",
  display: "swap",
});

export const metadata = {
  title: "ચામુંડા કોમ્પ્યુટર",
  description: "પ્રિન્ટમાં ગુણવત્તા... સેવામાં શ્રેષ્ઠતા...",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="gu"
      className={`${hindVadodara.variable} ${shrikhand.variable}`}
      // data-reduced-motion is toggled by the owner's "Reduce animation" switch.
      // Default is unset (animations on). The toggle writes this attribute and
      // persists the choice in localStorage, read on mount by motion.js (Phase 5M).
    >
      <body>{children}</body>
    </html>
  );
}

/*
 * ── Shrikhand + Gujarati script ──────────────────────────────────────────────
 *
 * Shrikhand (Google Fonts) supports Latin and Devanagari only.
 * It does NOT support Gujarati script (Unicode block U+0A80–U+0AFF).
 *
 * This means:
 *  • The shop name in Gujarati — "ચામુંડા કોમ્પ્યુટર" — will NOT render in
 *    Shrikhand. The browser falls back to the OS Gujarati font (usually
 *    Noto Sans Gujarati), which is a regular-weight sans, breaking the
 *    signboard look.
 *  • The token (always Latin/ASCII), price total (numbers, always Latin),
 *    and customer-side page titles that are written in English are fine.
 *
 * Decision (Design.md says "If not, use Hind Vadodara 700 for Gujarati headings"):
 *  → Gujarati text that would normally be in Shrikhand (shop name strip,
 *    Gujarati page titles) uses Hind Vadodara weight 700 instead.
 *  → English/Latin display text (order token, price total) uses Shrikhand.
 *  → The CSS helper class .display-gu sets font-family to var(--font-body)
 *    at weight 700. The .display-en / .display class uses var(--font-display).
 *    Both are defined in globals.css (Phase 3 adds them when building the
 *    shop name strip).
 *
 * No action needed from you on this. The fallback is automatic. This note
 * is here so the decision is not silently lost.
 * ─────────────────────────────────────────────────────────────────────────────
 */
