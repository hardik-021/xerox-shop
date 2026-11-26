"use client";

import { useEffect, useState } from "react";
import { isReducedMotion } from "../lib/motion.js";

/**
 * components/RequestPopup.js
 *
 * Shown after a request service (kankotri, cards, banner, contact) is submitted.
 * Per Design.md:
 * - A slip (white, hard shadow, perforated edge).
 * - Moment 11: Request sent.
 *   - Popup slip prints out of the slot like the order slip (900ms line feed).
 *   - "Sent" stamp lands with thunk easing.
 *   - Reference number simply appears, with no scramble.
 * - Two buttons: Call (primary blue) and WhatsApp (green).
 * - For "from" prices, adds "The final price will be confirmed by the owner."
 */
export default function RequestPopup({
  isOpen,
  onClose,
  token,
  isEstimate = false,
  locale = "gu",
}) {
  const [showStamp, setShowStamp] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowStamp(false);
      return;
    }

    if (isReducedMotion()) {
      setShowStamp(true);
      return;
    }

    // Slip prints over 900ms, then stamp thunks down
    const timer = setTimeout(() => {
      setShowStamp(true);
    }, 750);

    return () => clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 1000,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div style={{ width: "100%", maxWidth: "400px" }}>
        {/* Black Printer Slot */}
        <div
          aria-hidden="true"
          style={{
            width: "100%",
            height: "8px",
            backgroundColor: "var(--color-toner)",
            borderRadius: "2px",
            marginBottom: "2px",
          }}
        />

        {/* Printed Popup Slip (Moment 11: Slides out with line feed) */}
        <div
          className="sheet hard-shadow animate-slip-print"
          style={{
            position: "relative",
            width: "100%",
            backgroundColor: "var(--color-sheet)",
            outline: "2px solid var(--color-toner)",
            padding: "24px 20px 28px",
            overflow: "hidden",
          }}
        >
          {/* Sent Stamp with Thunk Landing (Moment 11) */}
          {showStamp && (
            <div
              className="animate-stamp-thunk"
              style={{
                position: "absolute",
                top: "16px",
                right: "-6px",
                transform: "rotate(6deg)",
                zIndex: 10,
              }}
            >
              <span className="stamp stamp--paid" style={{ fontSize: "0.875rem" }}>
                {locale === "gu" ? "મોકલાઈ ગયું" : "Sent"}
              </span>
            </div>
          )}

          {/* Title */}
          <h2
            style={{
              margin: "0 0 12px",
              fontSize: "1.25rem",
              fontWeight: 700,
              color: "var(--color-toner)",
            }}
          >
            {locale === "gu" ? "વિગત સફળતાપૂર્વક મોકલાઈ ગઈ" : "Details Sent Successfully"}
          </h2>

          {/* Reference Number Box (Displays cleanly without scramble) */}
          <div
            style={{
              backgroundColor: "var(--color-desk)",
              border: "2px solid var(--color-toner)",
              padding: "12px",
              textAlign: "center",
              margin: "16px 0",
            }}
          >
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: "var(--color-muted)",
              }}
            >
              {locale === "gu" ? "રેફરન્સ નંબર" : "REFERENCE NUMBER"}
            </span>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "2.25rem",
                lineHeight: 1.1,
                marginTop: "4px",
                color: "var(--color-toner)",
              }}
            >
              {token}
            </div>
          </div>

          <p style={{ fontSize: "0.9375rem", lineHeight: 1.5, color: "var(--color-toner)", margin: "0 0 12px" }}>
            {locale === "gu"
              ? "તમારી વિગત અમને મળી ગઈ છે. ઓર્ડર કન્ફર્મ કરવા માલિકનો સંપર્ક કરો."
              : "Your details were sent. Please contact the owner to complete your order."}
          </p>

          {isEstimate && (
            <p
              style={{
                fontSize: "0.8125rem",
                color: "var(--color-muted)",
                backgroundColor: "var(--color-desk)",
                padding: "8px 10px",
                borderLeft: "3px solid var(--color-riso-yellow)",
                margin: "0 0 16px",
              }}
            >
              {locale === "gu"
                ? "નોંધ: આશરે કિંમત છે. ડિઝાઇન અને જથ્થા મુજબ અંતિમ ભાવ માલિક જણાવશે."
                : "Note: Estimated price. Final price will be confirmed by the owner."}
            </p>
          )}

          {/* Contact Action Buttons (Tactile) */}
          <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
            <a
              href="tel:9998481954"
              className="tactile"
              style={{
                flex: 1,
                height: "44px",
                border: "2px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                backgroundColor: "var(--color-riso-blue)",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.9375rem",
                textDecoration: "none",
              }}
            >
              {locale === "gu" ? "ફોન કરો" : "Call"}
            </a>

            <a
              href={`https://wa.me/919998481954?text=${encodeURIComponent(
                locale === "gu"
                  ? `નમસ્તે, મારો રેફરન્સ નંબર ${token} છે.`
                  : `Hello, my reference number is ${token}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile"
              style={{
                flex: 1,
                height: "44px",
                border: "2px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                backgroundColor: "var(--color-riso-green)",
                color: "var(--color-toner)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.9375rem",
                textDecoration: "none",
              }}
            >
              WhatsApp
            </a>
          </div>

          <div style={{ textAlign: "center", marginTop: "12px" }}>
            <button
              type="button"
              onClick={onClose}
              className="tactile"
              style={{
                background: "transparent",
                border: "none",
                fontSize: "0.8125rem",
                fontWeight: 600,
                color: "var(--color-muted)",
                cursor: "pointer",
                padding: "6px 12px",
                textDecoration: "underline",
              }}
            >
              {locale === "gu" ? "બંધ કરો" : "Close"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
