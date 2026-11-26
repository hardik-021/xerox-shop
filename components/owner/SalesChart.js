"use client";

/**
 * components/owner/SalesChart.js
 *
 * Hand-drawn SVG Sales Bar Chart per Design.md:
 * - Hand-drawn print room aesthetic.
 * - Misregistration offset: a flat Riso pink layer (#FF48B0) sits 3px offset
 *   behind each blue bar (#0078BF), mimicking an imperfect print registration.
 * - Grow-in animation: bars grow from baseline in 300ms once on load.
 * - Pure SVG rendering with responsive coordinate scaling.
 * - Interactive hover tooltips showing online vs counter breakdown.
 */
import { useState, useMemo } from "react";

export default function SalesChart({
  points = [],
  mode = "daily",
  t,
  locale = "gu",
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const labels = t.sales || {};

  // Dimensions & padding
  const W = 800;
  const H = 280;
  const margin = { top: 30, right: 20, bottom: 35, left: 55 };
  const innerW = W - margin.left - margin.right;
  const innerH = H - margin.top - margin.bottom;

  // Maximum sales value for scale
  const maxVal = useMemo(() => {
    const m = Math.max(...points.map((p) => p.total), 0);
    if (m <= 0) return 1000;
    // Round up to nearest nice round number
    const step = Math.pow(10, Math.floor(Math.log10(m)));
    return Math.ceil(m / step) * step;
  }, [points]);

  // Y-axis ticks (4 intervals)
  const yTicks = useMemo(() => {
    const ticks = [];
    const count = 4;
    for (let i = 0; i <= count; i++) {
      ticks.push(Math.round((maxVal / count) * i));
    }
    return ticks;
  }, [maxVal]);

  const numPoints = points.length;
  const bandW = innerW / Math.max(numPoints, 1);
  const barW = Math.max(Math.min(bandW * 0.65, 24), 6);

  // Today's date key for highlighting current day
  const todayKey = useMemo(() => {
    const d = new Date();
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const dy = String(d.getDate()).padStart(2, "0");
    return `${yr}-${mo}-${dy}`;
  }, []);

  return (
    <div style={{ position: "relative", width: "100%", overflowX: "auto" }}>
      {/* CSS Keyframe for the 300ms grow-in animation from baseline */}
      <style>{`
        @keyframes barGrowIn {
          from {
            transform: scaleY(0);
          }
          to {
            transform: scaleY(1);
          }
        }
        .bar-animated {
          transform-origin: bottom;
          animation: barGrowIn 300ms cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
        }
      `}</style>

      {/* SVG Canvas */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{
          width: "100%",
          height: "auto",
          minWidth: mode === "daily" ? "640px" : "480px",
          display: "block",
        }}
        role="img"
        aria-label="Sales bar chart"
      >
        {/* Y Grid lines and tick labels */}
        {yTicks.map((val, idx) => {
          const y = margin.top + innerH - (val / maxVal) * innerH;
          return (
            <g key={idx}>
              <line
                x1={margin.left}
                x2={W - margin.right}
                y1={y}
                y2={y}
                stroke="#D1D5DB"
                strokeWidth="1"
                strokeDasharray={val === 0 ? "none" : "3,3"}
              />
              <text
                x={margin.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#55575C"
                fontFamily="var(--font-body)"
                fontWeight="600"
              >
                ₹{val >= 1000 ? `${val / 1000}k` : val}
              </text>
            </g>
          );
        })}

        {/* Bars with Misregistration Offset Layer */}
        {points.map((pt, idx) => {
          const cx = margin.left + idx * bandW + bandW / 2;
          const x = cx - barW / 2;
          const barH = (pt.total / maxVal) * innerH;
          const y = margin.top + innerH - barH;
          const isToday = pt.key === todayKey;

          if (pt.total <= 0) {
            // Draw x-axis label even if value is 0
            const shouldLabel =
              mode === "monthly" ||
              idx === 0 ||
              idx === points.length - 1 ||
              (idx + 1) % 5 === 0;

            return (
              <g key={pt.key}>
                {shouldLabel && (
                  <text
                    x={cx}
                    y={H - 12}
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-body)"
                    fontWeight={isToday ? 700 : 500}
                    fill={isToday ? "var(--color-toner)" : "#55575C"}
                  >
                    {pt.label}
                  </text>
                )}
                {/* Transparent hit area for hover */}
                <rect
                  x={margin.left + idx * bandW}
                  y={margin.top}
                  width={bandW}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{ cursor: "pointer" }}
                />
              </g>
            );
          }

          const shouldLabel =
            mode === "monthly" ||
            idx === 0 ||
            idx === points.length - 1 ||
            (idx + 1) % 5 === 0;

          return (
            <g key={pt.key}>
              {/* 1. Misregistration Offset Layer: Flat Riso Pink (#FF48B0) offset 3px behind */}
              <rect
                className="bar-animated"
                x={x + 3}
                y={y + 3}
                width={barW}
                height={Math.max(barH - 3, 2)}
                fill="var(--color-riso-pink)"
                rx="2"
              />

              {/* 2. Primary Blue Bar (#0078BF) with 1px toner outline */}
              <rect
                className="bar-animated"
                x={x}
                y={y}
                width={barW}
                height={barH}
                fill={hoveredIdx === idx ? "#00629B" : "var(--color-riso-blue)"}
                stroke="var(--color-toner)"
                strokeWidth="1.5"
                rx="2"
              />

              {/* X Axis Label */}
              {shouldLabel && (
                <text
                  x={cx}
                  y={H - 12}
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="var(--font-body)"
                  fontWeight={isToday ? 700 : 600}
                  fill={isToday ? "var(--color-toner)" : "#55575C"}
                >
                  {pt.label}
                </text>
              )}

              {/* Interactive Hit Box */}
              <rect
                x={margin.left + idx * bandW}
                y={margin.top}
                width={bandW}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: "pointer" }}
              />
            </g>
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {hoveredIdx !== null && points[hoveredIdx] && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "20px",
            backgroundColor: "var(--color-sheet)",
            border: "2px solid var(--color-toner)",
            padding: "8px 12px",
            fontSize: "0.8125rem",
            boxShadow: "2px 2px 0 var(--color-toner)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          <div style={{ fontWeight: 700, borderBottom: "1px solid #000", paddingBottom: "2px", marginBottom: "4px" }}>
            {points[hoveredIdx].key}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
            <span>{labels.legendOnline}:</span>
            <strong>₹{points[hoveredIdx].online}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
            <span>{labels.legendCounter}:</span>
            <strong>₹{points[hoveredIdx].counter}</strong>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "12px",
              borderTop: "1px dashed #000",
              marginTop: "4px",
              paddingTop: "2px",
              fontWeight: 700,
            }}
          >
            <span>{labels.colTotal}:</span>
            <span>₹{points[hoveredIdx].total}</span>
          </div>
        </div>
      )}
    </div>
  );
}
