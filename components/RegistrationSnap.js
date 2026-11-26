"use client";

import { useEffect, useState } from "react";
import { isReducedMotion } from "../lib/motion.js";

/**
 * components/RegistrationSnap.js
 *
 * Moment 1: Registration snap.
 * First visit of a session only, ~700ms.
 * The shop name is printed three times in Blue, Pink, and Yellow, offset 8 to 10px
 * with multiply blending. The layers slide into register, then the black name settles.
 * Never delays the page. Skipped on subsequent visits (sessionStorage).
 * Colored layers are aria-hidden="true".
 */
export default function RegistrationSnap({ shopName, locale = "gu" }) {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (isReducedMotion()) return;
    try {
      const played = sessionStorage.getItem("snap_played");
      if (!played) {
        setIsPlaying(true);
        sessionStorage.setItem("snap_played", "1");
        const timer = setTimeout(() => {
          setIsPlaying(false);
        }, 750);
        return () => clearTimeout(timer);
      }
    } catch {
      // In case sessionStorage is blocked
    }
  }, []);

  const fontFamily =
    locale === "gu" ? "var(--font-body)" : "var(--font-display)";

  return (
    <div
      style={{
        position: "relative",
        display: "inline-block",
        lineHeight: locale === "gu" ? 1.7 : 1.3,
      }}
    >
      {/* Registration Snap Animated Layers (First session visit only) */}
      {isPlaying && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            userSelect: "none",
            mixBlendMode: "multiply",
          }}
        >
          {/* Blue layer */}
          <span
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              fontFamily,
              fontWeight: 700,
              fontSize: "1.5rem",
              color: "var(--color-riso-blue)",
              transform: "translate(-8px, -4px)",
              transition: "transform 650ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity 650ms ease",
              animation: "snapLayerIn 700ms forwards",
            }}
          >
            {shopName}
          </span>

          {/* Pink layer */}
          <span
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              fontFamily,
              fontWeight: 700,
              fontSize: "1.5rem",
              color: "var(--color-riso-pink)",
              transform: "translate(8px, 6px)",
              transition: "transform 650ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity 650ms ease",
              animation: "snapLayerIn 700ms forwards",
            }}
          >
            {shopName}
          </span>

          {/* Yellow layer */}
          <span
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              fontFamily,
              fontWeight: 700,
              fontSize: "1.5rem",
              color: "var(--color-riso-yellow)",
              transform: "translate(-4px, 8px)",
              transition: "transform 650ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity 650ms ease",
              animation: "snapLayerIn 700ms forwards",
            }}
          >
            {shopName}
          </span>
        </div>
      )}

      {/* Primary Black Shop Name */}
      <span
        lang={locale}
        style={{
          position: "relative",
          zIndex: 1,
          fontFamily,
          fontWeight: 700,
          fontSize: "1.5rem",
          color: "var(--color-toner)",
          opacity: isPlaying ? 0.9 : 1,
          transition: "opacity 200ms ease",
        }}
      >
        {shopName}
      </span>

      <style jsx>{`
        @keyframes snapLayerIn {
          0% {
            opacity: 0.9;
          }
          75% {
            transform: translate(0, 0);
            opacity: 0.8;
          }
          100% {
            transform: translate(0, 0);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
