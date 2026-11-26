"use client";

import { useState, useEffect } from "react";
import { scrambleText, vibrate, isReducedMotion } from "../lib/motion.js";

/**
 * components/OrderSlip.js
 *
 * Printed ticket order slip per Design.md:
 * - Moment 6: Slip printer.
 *   - Black printer slot appears at top.
 *   - Slip slides out over 900ms with line feed easing steps(8, end).
 *   - Token digits scramble for 500ms, then lock.
 *   - Stamp lands with thunk easing cubic-bezier(.3, 1.5, .5, 1) and slip shakes for 40ms.
 *   - Android phones get a 20ms vibration with the stamp.
 *   - Reduced motion shows instant slip, no slide, direct token, instant stamp.
 */
export default function OrderSlip({ order, locale = "gu" }) {
  const token = order.token || "------";
  const serviceName =
    locale === "gu"
      ? order.service_name_gu
      : order.service_name_en || order.service_name_gu;
  const total = order.total_price;
  const isEstimate = order.price_is_estimate;
  const dateStr = order.created_at
    ? new Date(order.created_at).toLocaleDateString(
        locale === "gu" ? "gu-IN" : "en-IN",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
        }
      )
    : "";

  const stampText =
    order.payment_method === "cash"
      ? "Cash"
      : order.payment_status === "paid"
      ? "Paid"
      : "Unpaid";
  const stampClass =
    order.payment_method === "cash"
      ? "stamp--cash"
      : order.payment_status === "paid"
      ? "stamp--paid"
      : "stamp--unpaid";

  const [displayToken, setDisplayToken] = useState(token);
  const [showStamp, setShowStamp] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    if (isReducedMotion()) {
      setDisplayToken(token);
      setShowStamp(true);
      return;
    }

    // 1. Scramble token digits for 500ms, then lock
    const cancelScramble = scrambleText(setDisplayToken, token, 500);

    // 2. After slip finishes sliding out (900ms), stamp lands with thunk, shakes 40ms, vibrates 20ms
    const stampTimer = setTimeout(() => {
      setShowStamp(true);
      setIsShaking(true);
      vibrate(20);

      const shakeTimer = setTimeout(() => {
        setIsShaking(false);
      }, 40);

      return () => clearTimeout(shakeTimer);
    }, 900);

    return () => {
      cancelScramble();
      clearTimeout(stampTimer);
    };
  }, [token]);

  return (
    <div style={{ maxWidth: "360px", margin: "0 auto" }}>
      {/* Black Printer Slot at the top */}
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

      {/* Slip Sheet Sliding Out from Slot */}
      <div
        className={`sheet hard-shadow animate-slip-print ${
          isShaking ? "animate-slip-shake" : ""
        }`}
        style={{
          position: "relative",
          backgroundColor: "var(--color-sheet)",
          outline: "2px solid var(--color-toner)",
          padding: "24px 20px 32px",
          overflow: "hidden",
        }}
      >
        {/* Tilted Stamp Landing across Corner */}
        {showStamp && (
          <div
            className="animate-stamp-thunk"
            style={{
              position: "absolute",
              top: "16px",
              right: "-8px",
              transform: "rotate(-7deg)",
              zIndex: 10,
            }}
          >
            <span
              className={`stamp ${stampClass}`}
              style={{ fontSize: "0.875rem" }}
            >
              {stampText}
            </span>
          </div>
        )}

        {/* Header */}
        <div
          style={{
            textAlign: "center",
            borderBottom: "2px solid var(--color-toner)",
            paddingBottom: "12px",
            marginBottom: "16px",
          }}
        >
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "1rem",
              margin: "0 0 2px",
              color: "var(--color-toner)",
            }}
          >
            {locale === "gu" ? "ચામુંડા કોમ્પ્યુટર" : "Chamunda Computer"}
          </p>
          <p
            style={{
              margin: 0,
              fontSize: "0.75rem",
              color: "var(--color-muted)",
            }}
          >
            રાછરડા • 9998481954
          </p>
        </div>

        {/* Order Token (Signboard Voice - Shrikhand) */}
        <div style={{ textAlign: "center", margin: "20px 0" }}>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--color-muted)",
            }}
          >
            {locale === "gu" ? "ઓર્ડર ટોકન" : "ORDER TOKEN"}
          </span>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "2.75rem",
              color: "var(--color-toner)",
              letterSpacing: "0.08em",
              lineHeight: 1.1,
              margin: "4px 0",
            }}
          >
            {displayToken}
          </div>
          <span style={{ fontSize: "0.8125rem", color: "var(--color-muted)" }}>
            {locale === "gu"
              ? "કાઉન્ટર પર આ ટોકન બતાવો"
              : "Show this token at counter"}
          </span>
        </div>

        {/* Details Box */}
        <div
          style={{
            borderTop: "1px dashed var(--color-toner)",
            borderBottom: "1px dashed var(--color-toner)",
            padding: "12px 0",
            margin: "16px 0",
            fontSize: "0.875rem",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "6px",
            }}
          >
            <span style={{ color: "var(--color-muted)" }}>
              {locale === "gu" ? "સેવા" : "Service"}:
            </span>
            <span style={{ fontWeight: 700 }}>{serviceName}</span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "6px",
            }}
          >
            <span style={{ color: "var(--color-muted)" }}>
              {locale === "gu" ? "ગ્રાહક" : "Customer"}:
            </span>
            <span style={{ fontWeight: 600 }}>{order.customer_name}</span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "6px",
            }}
          >
            <span style={{ color: "var(--color-muted)" }}>
              {locale === "gu" ? "તારીખ" : "Date"}:
            </span>
            <span>{dateStr}</span>
          </div>

          {total !== null && total !== undefined && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: "10px",
                paddingTop: "8px",
                borderTop: "1px solid var(--color-desk)",
              }}
            >
              <span style={{ fontWeight: 700 }}>
                {locale === "gu" ? "કુલ રકમ" : "Amount"}:
              </span>
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "1.25rem",
                  fontWeight: 700,
                }}
              >
                {isEstimate ? `from ₹${total}` : `₹${total}`}
              </span>
            </div>
          )}
        </div>

        {/* Perforated edge tear line styling at the bottom */}
        <div
          style={{
            borderTop: "2px dashed var(--color-muted)",
            marginTop: "20px",
            paddingTop: "6px",
            textAlign: "center",
            fontSize: "0.6875rem",
            color: "var(--color-muted)",
            letterSpacing: "0.08em",
          }}
        >
          ✂ ----------------------------------------
        </div>
      </div>
    </div>
  );
}
