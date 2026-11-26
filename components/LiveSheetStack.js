"use client";

/**
 * components/LiveSheetStack.js
 *
 * Drawn sheet next to the Xerox form that reflects options as they are chosen:
 * - Color shows a strip of Blue, Pink, and Yellow along the bottom.
 * - Black and white shows one black strip.
 * - One side is a plain sheet.
 * - Both sides adds faint lines along the back edge.
 * - Copies show as stacked sheets, each offset 3px, up to 5 sheets, then "+N".
 * - A3 draws the sheet larger than A4.
 */
export default function LiveSheetStack({
  paperSize = "A4",
  colorMode = "bw",
  sides = "single",
  copies = 1,
}) {
  const isA3 = paperSize === "A3";
  const isColor = colorMode === "color";
  const isDouble = sides === "double";

  // Stack depth: up to 5 sheets visualized
  const stackCount = Math.min(Math.max(1, copies), 5);
  const extraCopies = copies > 5 ? copies - 5 : 0;

  // Scale dimensions for A4 vs A3
  const widthPx = isA3 ? 190 : 160;
  const heightPx = isA3 ? 245 : 210;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px 10px",
        minHeight: "270px",
      }}
      aria-hidden="true"
    >
      <div
        style={{
          position: "relative",
          width: `${widthPx + stackCount * 4}px`,
          height: `${heightPx + stackCount * 4}px`,
        }}
      >
        {/* Render stacked under-sheets for multiple copies (Moment 3: 120ms transitions) */}
        {Array.from({ length: stackCount - 1 }).map((_, idx) => {
          const offset = (idx + 1) * 3;
          return (
            <div
              key={idx}
              style={{
                position: "absolute",
                top: `${offset}px`,
                left: `${offset}px`,
                width: `${widthPx}px`,
                height: `${heightPx}px`,
                backgroundColor: "var(--color-sheet)",
                outline: "2px solid var(--color-toner)",
                zIndex: idx + 1,
                transition: "transform var(--t-fast) var(--ease-out), opacity var(--t-fast) var(--ease-out)",
              }}
            />
          );
        })}

        {/* Top Sheet (Active) */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: `${widthPx}px`,
            height: `${heightPx}px`,
            backgroundColor: "var(--color-sheet)",
            outline: "2px solid var(--color-toner)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "12px",
            zIndex: 10,
            boxSizing: "border-box",
            transition: "transform var(--t-fast) var(--ease-out), opacity var(--t-fast) var(--ease-out)",
          }}
        >
          {/* Top header badge on sheet */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontWeight: 700,
                fontSize: "0.75rem",
                padding: "2px 6px",
                border: "1px solid var(--color-toner)",
                background: isA3 ? "var(--color-riso-yellow)" : "var(--color-desk)",
              }}
            >
              {paperSize}
            </span>

            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-muted)",
              }}
            >
              {isDouble ? "2-sided" : "1-sided"}
            </span>
          </div>

          {/* Center decorative content showing page lines or reverse bleed lines */}
          <div style={{ flex: 1, padding: "12px 0", display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ height: "4px", width: "40%", background: "var(--color-toner)" }} />
            <div style={{ height: "2px", width: "85%", background: "var(--color-desk)" }} />
            <div style={{ height: "2px", width: "95%", background: "var(--color-desk)" }} />
            <div style={{ height: "2px", width: "70%", background: "var(--color-desk)" }} />

            {/* If double-sided, show faint shadow/bleed lines representing back-edge print */}
            {isDouble && (
              <div
                style={{
                  marginTop: "8px",
                  padding: "6px 8px",
                  borderLeft: "2px dashed var(--color-muted)",
                  opacity: 0.65,
                }}
              >
                <div style={{ height: "2px", width: "80%", background: "var(--color-muted)", marginBottom: "4px" }} />
                <div style={{ height: "2px", width: "60%", background: "var(--color-muted)" }} />
              </div>
            )}
          </div>

          {/* Bottom Ink Strip */}
          {isColor ? (
            /* Color: Riso Blue, Riso Pink, Riso Yellow stripes */
            <div style={{ display: "flex", height: "8px", outline: "1px solid var(--color-toner)" }}>
              <div style={{ flex: 1, background: "var(--color-riso-blue)" }} />
              <div style={{ flex: 1, background: "var(--color-riso-pink)" }} />
              <div style={{ flex: 1, background: "var(--color-riso-yellow)" }} />
            </div>
          ) : (
            /* Black & White: solid black strip */
            <div
              style={{
                height: "8px",
                background: "var(--color-toner)",
              }}
            />
          )}
        </div>

        {/* Stack counter label if >5 copies */}
        {extraCopies > 0 && (
          <span
            style={{
              position: "absolute",
              bottom: "-12px",
              right: "-12px",
              background: "var(--color-riso-yellow)",
              border: "2px solid var(--color-toner)",
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "0.75rem",
              padding: "2px 6px",
              zIndex: 20,
            }}
          >
            +{extraCopies}
          </span>
        )}
      </div>

      <p
        style={{
          marginTop: "16px",
          fontFamily: "var(--font-body)",
          fontSize: "0.8125rem",
          color: "var(--color-muted)",
          textAlign: "center",
        }}
      >
        {paperSize} • {isColor ? "Color" : "B/W"} • {isDouble ? "Both sides" : "One side"} • {copies} {copies === 1 ? "copy" : "copies"}
      </p>
    </div>
  );
}
