"use client";

import { useState, useEffect } from "react";
import { odometer, isReducedMotion } from "../lib/motion.js";

/**
 * components/RateBoard.js
 *
 * Painted shop board style 2x2 rate board popup for Xerox:
 * - Color one side (Rs 10)
 * - Color both sides (Rs 15)
 * - Black & White one side (Rs 2)
 * - Black & White both sides (Rs 3)
 * - Moment 9: Opens as bottom sheet / modal. The four prices count up from 0
 *   in 400ms, once per open.
 */
export default function RateBoard({ isOpen, onClose, config, t, locale }) {
  const colorSingle = config?.color_single ?? 10;
  const colorDouble = config?.color_double ?? 15;
  const bwSingle = config?.bw_single ?? 2;
  const bwDouble = config?.bw_double ?? 3;

  const [dispColorSingle, setDispColorSingle] = useState(0);
  const [dispColorDouble, setDispColorDouble] = useState(0);
  const [dispBwSingle, setDispBwSingle] = useState(0);
  const [dispBwDouble, setDispBwDouble] = useState(0);

  useEffect(() => {
    if (!isOpen) return;

    if (isReducedMotion()) {
      setDispColorSingle(colorSingle);
      setDispColorDouble(colorDouble);
      setDispBwSingle(bwSingle);
      setDispBwDouble(bwDouble);
      return;
    }

    // 400ms count-up from 0 per Moment 9
    const c1 = odometer(setDispColorSingle, 0, colorSingle, 400);
    const c2 = odometer(setDispColorDouble, 0, colorDouble, 400);
    const c3 = odometer(setDispBwSingle, 0, bwSingle, 400);
    const c4 = odometer(setDispBwDouble, 0, bwDouble, 400);

    return () => {
      c1();
      c2();
      c3();
      c4();
    };
  }, [isOpen, colorSingle, colorDouble, bwSingle, bwDouble]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rateboard-heading"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.45)",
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
      <div
        className="sheet"
        style={{
          width: "100%",
          maxWidth: "420px",
          backgroundColor: "var(--color-sheet)",
          outline: "2px solid var(--color-toner)",
          padding: "24px",
          boxShadow: "6px 6px 0 var(--color-toner)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "16px",
          }}
        >
          <div>
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "0.75rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                color: "var(--color-muted)",
              }}
            >
              {locale === "gu" ? "ભાવ પત્રક" : "RATE BOARD"}
            </span>
            <h2
              id="rateboard-heading"
              style={{
                fontFamily:
                  locale === "gu" ? "var(--font-body)" : "var(--font-display)",
                fontWeight: 700,
                fontSize: "1.25rem",
                margin: "4px 0 0",
                color: "var(--color-toner)",
              }}
            >
              {t.xerox.rateBoardTitle}
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label={t.xerox.rateBoardClose}
            className="tactile"
            style={{
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              background: "var(--color-sheet)",
              fontWeight: 700,
              fontSize: "1rem",
              width: "36px",
              height: "36px",
              cursor: "pointer",
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* 2x2 Painted Shop Board Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
            margin: "20px 0",
          }}
        >
          {/* Color 1 side */}
          <div
            style={{
              border: "2px solid var(--color-toner)",
              padding: "16px 12px",
              textAlign: "center",
              background: "var(--color-sheet)",
              borderTop: "6px solid var(--color-riso-blue)",
            }}
          >
            <div
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--color-muted)",
                marginBottom: "6px",
              }}
            >
              {t.xerox.rates.colorSingle}
            </div>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "2rem",
                color: "var(--color-toner)",
                lineHeight: 1,
              }}
            >
              ₹{dispColorSingle}
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--color-muted)",
                marginTop: "4px",
              }}
            >
              {t.xerox.rates.perPage}
            </div>
          </div>

          {/* Color both sides */}
          <div
            style={{
              border: "2px solid var(--color-toner)",
              padding: "16px 12px",
              textAlign: "center",
              background: "var(--color-sheet)",
              borderTop: "6px solid var(--color-riso-pink)",
            }}
          >
            <div
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--color-muted)",
                marginBottom: "6px",
              }}
            >
              {t.xerox.rates.colorDouble}
            </div>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "2rem",
                color: "var(--color-toner)",
                lineHeight: 1,
              }}
            >
              ₹{dispColorDouble}
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--color-muted)",
                marginTop: "4px",
              }}
            >
              {t.xerox.rates.perPage}
            </div>
          </div>

          {/* B/W 1 side */}
          <div
            style={{
              border: "2px solid var(--color-toner)",
              padding: "16px 12px",
              textAlign: "center",
              background: "var(--color-sheet)",
              borderTop: "6px solid var(--color-toner)",
            }}
          >
            <div
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--color-muted)",
                marginBottom: "6px",
              }}
            >
              {t.xerox.rates.bwSingle}
            </div>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "2rem",
                color: "var(--color-toner)",
                lineHeight: 1,
              }}
            >
              ₹{dispBwSingle}
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--color-muted)",
                marginTop: "4px",
              }}
            >
              {t.xerox.rates.perPage}
            </div>
          </div>

          {/* B/W both sides */}
          <div
            style={{
              border: "2px solid var(--color-toner)",
              padding: "16px 12px",
              textAlign: "center",
              background: "var(--color-sheet)",
              borderTop: "6px solid var(--color-toner)",
            }}
          >
            <div
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--color-muted)",
                marginBottom: "6px",
              }}
            >
              {t.xerox.rates.bwDouble}
            </div>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "2rem",
                color: "var(--color-toner)",
                lineHeight: 1,
              }}
            >
              ₹{dispBwDouble}
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--color-muted)",
                marginTop: "4px",
              }}
            >
              {t.xerox.rates.perPage}
            </div>
          </div>
        </div>

        {/* Paper Multiplier Notice */}
        <div
          style={{
            backgroundColor: "var(--color-desk)",
            border: "1px solid var(--color-toner)",
            padding: "8px 12px",
            fontSize: "0.8125rem",
            color: "var(--color-toner)",
            textAlign: "center",
            fontWeight: 500,
          }}
        >
          {locale === "gu"
            ? "A4 અને A3 બંને સાઈઝ માટે એકસમાન દર લાગુ પડશે."
            : "Same rates apply for both A4 and A3 sizes."}
        </div>
      </div>
    </div>
  );
}
