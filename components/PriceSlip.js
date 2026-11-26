"use client";

import { useState, useEffect, useRef } from "react";
import { odometer, isReducedMotion } from "../lib/motion.js";

/**
 * components/PriceSlip.js
 *
 * Sticky receipt strip per Design.md:
 * - Narrow receipt strip with a dotted line between each label and amount.
 * - Total in Shrikhand (numbers render properly in display font).
 * - Hard shadow (4px 4px 0 #000).
 * - Primary button (Place order / Send details) sits under it.
 * - Moment 5: Price slip.
 *   - Line items print in one at a time with the printer line feed, about 150ms each.
 *   - The total rolls like an odometer when it changes, with a brief yellow highlight behind it.
 */
export default function PriceSlip({
  items = [],
  total = 0,
  isEstimate = false,
  isFreeRequest = false,
  buttonLabel,
  buttonDisabled = false,
  onButtonClick,
  t,
  locale = "gu",
}) {
  const [dispTotal, setDispTotal] = useState(total || 0);
  const [isYellowFlashing, setIsYellowFlashing] = useState(false);
  const prevTotalRef = useRef(total);

  useEffect(() => {
    if (isReducedMotion()) {
      setDispTotal(total || 0);
      return;
    }

    if (prevTotalRef.current !== total) {
      setIsYellowFlashing(true);
      const flashTimer = setTimeout(() => setIsYellowFlashing(false), 400);
      const cancel = odometer(setDispTotal, prevTotalRef.current || 0, total || 0, 300);
      prevTotalRef.current = total;

      return () => {
        clearTimeout(flashTimer);
        cancel();
      };
    }
  }, [total]);

  return (
    <div
      className="sheet hard-shadow"
      style={{
        backgroundColor: "var(--color-sheet)",
        outline: "2px solid var(--color-toner)",
        padding: "16px",
        borderRadius: "var(--radius-sheet)",
      }}
    >
      {/* Header bar on slip */}
      <div
        style={{
          borderBottom: "1px dashed var(--color-toner)",
          paddingBottom: "8px",
          marginBottom: "12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "0.75rem",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {t.slip.receiptTitle}
        </span>
        <span
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "0.75rem",
            color: "var(--color-muted)",
          }}
        >
          {locale === "gu" ? "ચામુંડા કોમ્પ્યુટર" : "Chamunda"}
        </span>
      </div>

      {/* Line items with dotted leaders & Moment 5 staggered 150ms line feed print-in */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
        {items.map((it, idx) => (
          <div
            key={idx}
            className="animate-line-print"
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              fontSize: "0.875rem",
              fontFamily: "var(--font-body)",
              animationDelay: `${idx * 150}ms`,
            }}
          >
            <span style={{ color: "var(--color-toner)", whiteSpace: "nowrap" }}>{it.label}</span>
            <div
              style={{
                flex: 1,
                borderBottom: "1px dotted var(--color-muted)",
                margin: "0 8px",
                opacity: 0.6,
              }}
            />
            <span style={{ fontWeight: 600, color: "var(--color-toner)", whiteSpace: "nowrap" }}>
              {it.amount}
            </span>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div style={{ borderTop: "2px solid var(--color-toner)", margin: "10px 0" }} />

      {/* Total Section */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: "16px",
        }}
      >
        <div>
          <span
            style={{
              display: "block",
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "0.9375rem",
              color: "var(--color-toner)",
            }}
          >
            {isEstimate ? t.slip.totalEstimate : t.slip.total}
          </span>
          {isEstimate && (
            <span style={{ fontSize: "0.75rem", color: "var(--color-muted)" }}>
              {t.cards.fromNotice}
            </span>
          )}
        </div>

        <div style={{ textAlign: "right" }}>
          {isFreeRequest ? (
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontWeight: 700,
                fontSize: "0.875rem",
                color: "var(--color-muted)",
              }}
            >
              {t.slip.freeRequest}
            </span>
          ) : (
            <span
              className={isYellowFlashing ? "animate-yellow-flash" : ""}
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.75rem",
                fontWeight: 400,
                color: "var(--color-toner)",
                lineHeight: 1,
                display: "inline-block",
                padding: "0 4px",
                borderRadius: "2px",
              }}
            >
              {isEstimate
                ? `${locale === "gu" ? "આશરે " : "from "}₹${dispTotal}`
                : `₹${dispTotal}`}
            </span>
          )}
        </div>
      </div>

      {/* Action Button (One primary button per screen per Design.md, tactile Moment 4) */}
      <button
        type="button"
        disabled={buttonDisabled}
        onClick={onButtonClick}
        className="hard-shadow tactile"
        style={{
          width: "100%",
          height: "48px",
          border: "2px solid var(--color-toner)",
          borderRadius: "var(--radius-btn)",
          background: "var(--color-riso-blue)",
          color: "#FFFFFF",
          fontFamily: "var(--font-body)",
          fontWeight: 700,
          fontSize: "1rem",
          cursor: buttonDisabled ? "not-allowed" : "pointer",
          opacity: buttonDisabled ? 0.7 : 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {buttonLabel}
      </button>
    </div>
  );
}
