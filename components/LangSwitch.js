"use client";

/**
 * components/LangSwitch.js
 *
 * Client component: GU / EN language toggle.
 * Writes "locale" cookie and reloads the page so Server Components re-render
 * with the new locale. Fully accessible with aria-pressed.
 */
import { useTransition } from "react";

export default function LangSwitch({ currentLocale }) {
  const [isPending, startTransition] = useTransition();
  const isGu = currentLocale === "gu";

  function switchLocale() {
    const next = isGu ? "en" : "gu";
    // Set cookie — expires in 1 year.
    document.cookie = `locale=${next};path=/;max-age=${60 * 60 * 24 * 365};SameSite=Lax`;
    startTransition(() => {
      window.location.reload();
    });
  }

  return (
    <button
      onClick={switchLocale}
      disabled={isPending}
      aria-label={isGu ? "Switch to English" : "ગુજરાતીમાં બદલો"}
      aria-pressed={false}
      style={{
        fontFamily: "var(--font-body)",
        fontWeight: 700,
        fontSize: "0.875rem",
        border: "2px solid var(--color-toner)",
        borderRadius: "var(--radius-btn)",
        background: "var(--color-sheet)",
        color: "var(--color-toner)",
        padding: "0 12px",
        height: "36px",
        cursor: "pointer",
        lineHeight: 1,
        minWidth: "44px",
        opacity: isPending ? 0.6 : 1,
      }}
    >
      {isGu ? "EN" : "ગુ"}
    </button>
  );
}
