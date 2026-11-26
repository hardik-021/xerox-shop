"use client";

import { useEffect, useRef } from "react";
import { isReducedMotion } from "../lib/motion.js";

/**
 * components/StatusTracker.js
 *
 * Sequence status tracker per Design.md:
 * - A real sequence with numbered steps.
 * - Four square blocks in a row: pending (1), in_progress (2), ready (3), collected (4).
 * - Done blocks fill with status color. Current has a thick black outline.
 * - Moment 7: On status change, block fills with ink from left to right in 300ms.
 * - Ready adds a green stamp.
 */
export default function StatusTracker({ status = "pending", locale = "gu" }) {
  const steps = [
    { key: "pending", num: 1, labelGu: "પેન્ડિંગ", labelEn: "Pending", colorClass: "status-pending" },
    { key: "in_progress", num: 2, labelGu: "કામ ચાલુ", labelEn: "In progress", colorClass: "status-in-progress" },
    { key: "ready", num: 3, labelGu: "તૈયાર", labelEn: "Ready", colorClass: "status-ready" },
    { key: "collected", num: 4, labelGu: "સ્વીકારાયેલ", labelEn: "Collected", colorClass: "status-collected" },
  ];

  const statusOrder = { pending: 1, submitted: 1, in_progress: 2, ready: 3, collected: 4, done: 4 };
  const currentLevel = statusOrder[status] || 1;
  const prevLevelRef = useRef(currentLevel);

  useEffect(() => {
    prevLevelRef.current = currentLevel;
  }, [currentLevel]);

  const levelChanged = prevLevelRef.current !== currentLevel;

  return (
    <div style={{ margin: "24px 0" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "8px",
          maxWidth: "420px",
          margin: "0 auto",
        }}
      >
        {steps.map((st) => {
          const isDone = st.num < currentLevel;
          const isCurrent = st.num === currentLevel;
          const isRecentlyFilled = isCurrent && levelChanged && !isReducedMotion();
          const label = locale === "gu" ? st.labelGu : st.labelEn;

          return (
            <div key={st.key} style={{ textAlign: "center", position: "relative" }}>
              {/* Square step box */}
              <div
                className={isDone || isCurrent ? st.colorClass : ""}
                style={{
                  position: "relative",
                  width: "100%",
                  aspectRatio: "1 / 1",
                  maxHeight: "64px",
                  border: isCurrent ? "3px solid var(--color-toner)" : "2px solid var(--color-toner)",
                  backgroundColor: isDone || isCurrent ? undefined : "var(--color-sheet)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "1.125rem",
                  fontFamily: "var(--font-body)",
                  boxSizing: "border-box",
                  overflow: "hidden",
                }}
              >
                {/* 300ms Ink Fill layer from left to right (Moment 7) */}
                {isRecentlyFilled && (
                  <div
                    className="animate-ink-fill"
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundColor: "currentColor",
                      opacity: 0.15,
                      pointerEvents: "none",
                    }}
                  />
                )}

                <span style={{ position: "relative", zIndex: 1 }}>{st.num}</span>
              </div>

              {/* Step label */}
              <div
                style={{
                  marginTop: "6px",
                  fontSize: "0.75rem",
                  fontWeight: isCurrent ? 700 : 500,
                  color: isCurrent ? "var(--color-toner)" : "var(--color-muted)",
                }}
              >
                {label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ready Green Stamp Banner (Moment 7) */}
      {currentLevel === 3 && (
        <div style={{ textAlign: "center", marginTop: "16px" }}>
          <span
            className="stamp stamp--paid animate-stamp-thunk"
            style={{ fontSize: "1rem", padding: "4px 16px" }}
          >
            {locale === "gu" ? "✓ ઓર્ડર તૈયાર છે" : "✓ ORDER READY"}
          </span>
        </div>
      )}
    </div>
  );
}
