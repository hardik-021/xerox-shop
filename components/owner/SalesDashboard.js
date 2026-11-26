"use client";

/**
 * components/owner/SalesDashboard.js
 *
 * Owner Sales & Revenue Dashboard (Phase 9C).
 * Combines paid online orders and counter bill payments per Architecture.md and Design.md:
 * - Top KPI summary cards (Today, Month, Online, Counter, and Unpaid Balance).
 * - Hand-drawn SVG chart with 300ms grow-in animation and 3px pink offset layer.
 * - Daily and Monthly period toggle with previous/next navigators.
 * - Table view with detailed daily/monthly breakdown.
 * - Payment mode breakdown (Cash, UPI, Bank).
 * - One-click Excel (CSV) export for sales and bills.
 */
import { useState, useEffect } from "react";
import SalesChart from "./SalesChart.js";

export default function SalesDashboard({
  initialSalesData = {},
  locale = "gu",
  t,
}) {
  const labels = t.sales || {};

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthStr = String(now.getMonth() + 1).padStart(2, "0");

  const [mode, setMode] = useState(initialSalesData.mode || "daily");
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonthStr);
  const [activeTab, setActiveTab] = useState("chart"); // 'chart' | 'table'

  const [salesData, setSalesData] = useState(initialSalesData);
  const [loading, setLoading] = useState(false);

  // Period label for display
  const periodLabel = mode === "daily" ? `${year}-${month}` : String(year);

  // Fetch updated period data
  async function loadPeriodData(newMode, newYear, newMonth) {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/owner/sales?mode=${newMode}&year=${newYear}&month=${newMonth}`
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        setSalesData(data);
      }
    } catch {
      // Keep existing data on error
    } finally {
      setLoading(false);
    }
  }

  function handleModeChange(newMode) {
    setMode(newMode);
    loadPeriodData(newMode, year, month);
  }

  function handlePrev() {
    if (mode === "daily") {
      let m = parseInt(month, 10) - 1;
      let y = year;
      if (m < 1) {
        m = 12;
        y -= 1;
      }
      const mStr = String(m).padStart(2, "0");
      setYear(y);
      setMonth(mStr);
      loadPeriodData("daily", y, mStr);
    } else {
      const y = year - 1;
      setYear(y);
      loadPeriodData("monthly", y, month);
    }
  }

  function handleNext() {
    if (mode === "daily") {
      let m = parseInt(month, 10) + 1;
      let y = year;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      const mStr = String(m).padStart(2, "0");
      setYear(y);
      setMonth(mStr);
      loadPeriodData("daily", y, mStr);
    } else {
      const y = year + 1;
      setYear(y);
      loadPeriodData("monthly", y, month);
    }
  }

  function handleExportCsv() {
    const url = `/api/owner/sales/export?mode=${mode}&year=${year}&month=${month}`;
    window.open(url, "_blank");
  }

  const totals = salesData.totals || {
    online: 0,
    counter: 0,
    combined: 0,
    unpaidBalance: 0,
  };

  const byMode = salesData.byMode || { cash: 0, upi: 0, bank: 0 };
  const points = salesData.points || [];

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "16px" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "16px",
          borderBottom: "2px solid var(--color-toner)",
          paddingBottom: "12px",
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.5rem",
              fontWeight: 700,
              margin: 0,
            }}
          >
            {labels.title}
          </h1>
          <p
            style={{
              margin: "2px 0 0",
              fontSize: "0.875rem",
              color: "var(--color-muted)",
            }}
          >
            {labels.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          style={{
            height: "40px",
            padding: "0 18px",
            backgroundColor: "var(--color-sheet)",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            fontWeight: 700,
            fontSize: "0.875rem",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          📥 {labels.exportCsv}
        </button>
      </div>

      {/* Top KPI Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        {/* Total Combined Sales */}
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            padding: "16px",
            outline: "2px solid var(--color-toner)",
            borderRadius: 0,
          }}
        >
          <span style={{ fontSize: "0.8125rem", color: "var(--color-muted)" }}>
            {labels.kpiMonth} ({periodLabel})
          </span>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.75rem",
              fontWeight: 700,
              marginTop: "4px",
            }}
          >
            ₹{totals.combined}
          </div>
        </div>

        {/* Online Orders Earnings */}
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            padding: "16px",
            outline: "2px solid var(--color-toner)",
            borderRadius: 0,
          }}
        >
          <span style={{ fontSize: "0.8125rem", color: "var(--color-muted)" }}>
            {labels.kpiOnline}
          </span>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.75rem",
              fontWeight: 700,
              marginTop: "4px",
              color: "var(--color-riso-blue)",
            }}
          >
            ₹{totals.online}
          </div>
        </div>

        {/* Counter Bill Payments */}
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            padding: "16px",
            outline: "2px solid var(--color-toner)",
            borderRadius: 0,
          }}
        >
          <span style={{ fontSize: "0.8125rem", color: "var(--color-muted)" }}>
            {labels.kpiCounter}
          </span>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.75rem",
              fontWeight: 700,
              marginTop: "4px",
            }}
          >
            ₹{totals.counter}
          </div>
        </div>

        {/* Unpaid Balance (Shown Separately in Warning Pink) */}
        <div
          className="sheet"
          style={{
            backgroundColor:
              totals.unpaidBalance > 0
                ? "var(--color-riso-pink)"
                : "var(--color-sheet)",
            padding: "16px",
            outline: "2px solid var(--color-toner)",
            borderRadius: 0,
          }}
        >
          <span style={{ fontSize: "0.8125rem", fontWeight: 700 }}>
            {labels.kpiUnpaid}
          </span>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.75rem",
              fontWeight: 700,
              marginTop: "4px",
            }}
          >
            ₹{totals.unpaidBalance}
          </div>
        </div>
      </div>

      {/* Control Strip */}
      <div
        className="sheet"
        style={{
          backgroundColor: "var(--color-sheet)",
          padding: "12px 16px",
          outline: "2px solid var(--color-toner)",
          borderRadius: 0,
          marginBottom: "16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        {/* Daily vs Monthly Toggle */}
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            type="button"
            onClick={() => handleModeChange("daily")}
            style={{
              height: "36px",
              padding: "0 14px",
              border: "1.5px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                mode === "daily"
                  ? "var(--color-riso-yellow)"
                  : "var(--color-sheet)",
              fontWeight: mode === "daily" ? 700 : 500,
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
          >
            {labels.daily}
          </button>
          <button
            type="button"
            onClick={() => handleModeChange("monthly")}
            style={{
              height: "36px",
              padding: "0 14px",
              border: "1.5px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                mode === "monthly"
                  ? "var(--color-riso-yellow)"
                  : "var(--color-sheet)",
              fontWeight: mode === "monthly" ? 700 : 500,
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
          >
            {labels.monthly}
          </button>
        </div>

        {/* Period Navigation */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={handlePrev}
            style={{
              width: "36px",
              height: "36px",
              border: "1.5px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor: "var(--color-sheet)",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ‹
          </button>
          <strong
            style={{
              fontSize: "1rem",
              minWidth: "100px",
              textAlign: "center",
              fontFamily: "var(--font-display)",
            }}
          >
            {periodLabel}
          </strong>
          <button
            type="button"
            onClick={handleNext}
            style={{
              width: "36px",
              height: "36px",
              border: "1.5px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor: "var(--color-sheet)",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ›
          </button>
        </div>

        {/* Chart vs Table View Toggle */}
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            type="button"
            onClick={() => setActiveTab("chart")}
            style={{
              height: "36px",
              padding: "0 14px",
              border: "1.5px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                activeTab === "chart"
                  ? "var(--color-riso-yellow)"
                  : "var(--color-sheet)",
              fontWeight: activeTab === "chart" ? 700 : 500,
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
          >
            {labels.chart}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("table")}
            style={{
              height: "36px",
              padding: "0 14px",
              border: "1.5px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                activeTab === "table"
                  ? "var(--color-riso-yellow)"
                  : "var(--color-sheet)",
              fontWeight: activeTab === "table" ? 700 : 500,
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
          >
            {labels.table}
          </button>
        </div>
      </div>

      {/* Main View Area: Chart or Table */}
      <div
        className="sheet"
        style={{
          backgroundColor: "var(--color-sheet)",
          padding: "20px",
          outline: "2px solid var(--color-toner)",
          borderRadius: 0,
          marginBottom: "20px",
        }}
      >
        {loading ? (
          <div style={{ padding: "40px", textAlign: "center", fontWeight: 600 }}>
            Loading sales data...
          </div>
        ) : activeTab === "chart" ? (
          <div>
            {/* Chart Legend */}
            <div
              style={{
                display: "flex",
                gap: "16px",
                alignItems: "center",
                marginBottom: "16px",
                fontSize: "0.8125rem",
                fontWeight: 600,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span
                  style={{
                    width: "14px",
                    height: "14px",
                    backgroundColor: "var(--color-riso-blue)",
                    border: "1px solid var(--color-toner)",
                    display: "inline-block",
                  }}
                />
                <span>Total Combined Sales</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span
                  style={{
                    width: "14px",
                    height: "14px",
                    backgroundColor: "var(--color-riso-pink)",
                    border: "1px solid var(--color-toner)",
                    display: "inline-block",
                  }}
                />
                <span>Print Misregistration Offset</span>
              </div>
            </div>

            <SalesChart
              points={points}
              mode={mode}
              t={t}
              locale={locale}
            />
          </div>
        ) : (
          /* Table View */
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.875rem",
                textAlign: "left",
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: "var(--color-desk)",
                    borderBottom: "2px solid var(--color-toner)",
                  }}
                >
                  <th style={{ padding: "8px 12px" }}>{labels.colDate}</th>
                  <th style={{ padding: "8px 12px", textAlign: "right" }}>
                    {labels.colOrders}
                  </th>
                  <th style={{ padding: "8px 12px", textAlign: "right" }}>
                    {labels.colOnline}
                  </th>
                  <th style={{ padding: "8px 12px", textAlign: "right" }}>
                    {labels.colBills}
                  </th>
                  <th style={{ padding: "8px 12px", textAlign: "right" }}>
                    {labels.colCounter}
                  </th>
                  <th style={{ padding: "8px 12px", textAlign: "right" }}>
                    {labels.colTotal}
                  </th>
                </tr>
              </thead>
              <tbody>
                {points.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ padding: "24px", textAlign: "center", color: "var(--color-muted)" }}
                    >
                      {labels.noSalesInPeriod}
                    </td>
                  </tr>
                ) : (
                  points.map((pt) => (
                    <tr key={pt.key} style={{ borderBottom: "1px solid #000" }}>
                      <td style={{ padding: "8px 12px", fontWeight: 600 }}>
                        {pt.key}
                      </td>
                      <td style={{ padding: "8px 12px", textAlign: "right" }}>
                        {pt.ordersCount}
                      </td>
                      <td style={{ padding: "8px 12px", textAlign: "right" }}>
                        ₹{pt.online}
                      </td>
                      <td style={{ padding: "8px 12px", textAlign: "right" }}>
                        {pt.billsCount}
                      </td>
                      <td style={{ padding: "8px 12px", textAlign: "right" }}>
                        ₹{pt.counter}
                      </td>
                      <td
                        style={{
                          padding: "8px 12px",
                          textAlign: "right",
                          fontWeight: 700,
                        }}
                      >
                        ₹{pt.total}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr
                  style={{
                    borderTop: "2px solid var(--color-toner)",
                    backgroundColor: "var(--color-desk)",
                    fontWeight: 700,
                  }}
                >
                  <td style={{ padding: "10px 12px" }}>{labels.totalRow}</td>
                  <td style={{ padding: "10px 12px", textAlign: "right" }}>
                    {points.reduce((acc, p) => acc + p.ordersCount, 0)}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right" }}>
                    ₹{totals.online}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right" }}>
                    {points.reduce((acc, p) => acc + p.billsCount, 0)}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right" }}>
                    ₹{totals.counter}
                  </td>
                  <td
                    style={{
                      padding: "10px 12px",
                      textAlign: "right",
                      fontSize: "1rem",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    ₹{totals.combined}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Secondary Cards: Payment Mode & Source Breakdown */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "16px",
        }}
      >
        {/* Earnings by Payment Mode */}
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            padding: "16px",
            outline: "2px solid var(--color-toner)",
            borderRadius: 0,
          }}
        >
          <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 12px" }}>
            {labels.byMode}
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{labels.cash}</span>
              <strong>₹{byMode.cash}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{labels.upi} (Online + Counter)</span>
              <strong>₹{byMode.upi}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{labels.bank}</span>
              <strong>₹{byMode.bank}</strong>
            </div>
          </div>
        </div>

        {/* Source Breakdown */}
        <div
          className="sheet"
          style={{
            backgroundColor: "var(--color-sheet)",
            padding: "16px",
            outline: "2px solid var(--color-toner)",
            borderRadius: 0,
          }}
        >
          <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 12px" }}>
            {labels.bySource}
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{labels.onlineBadge}</span>
              <strong>
                ₹{totals.online} (
                {totals.combined > 0
                  ? Math.round((totals.online / totals.combined) * 100)
                  : 0}
                %)
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{labels.counterBadge}</span>
              <strong>
                ₹{totals.counter} (
                {totals.combined > 0
                  ? Math.round((totals.counter / totals.combined) * 100)
                  : 0}
                %)
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
