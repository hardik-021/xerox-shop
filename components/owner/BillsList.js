"use client";

/**
 * components/owner/BillsList.js
 *
 * Bills List, Filtering, Inline Status Updates, Payment Recording,
 * and Clean Black-on-White A4/A5 Printable Bill Modal.
 *
 * Implements Phase 9B requirements and Design.md:
 * - Search by customer name, phone, or bill number.
 * - Filter by job status (received, designing, printing, ready, delivered).
 * - Filter by payment status (all, balance due, fully paid).
 * - Inline job status updates with instant feedback.
 * - Receive Payment dialog (amount, payment mode: cash/upi/bank, notes).
 * - View & Print modal supporting clean black-on-white A4/A5 paper layout.
 */
import { useState, useMemo, useEffect } from "react";
import {
  JOB_STATUSES,
  PAYMENT_MODES,
  formatBillNo,
  calcLineAmount,
  filterBills,
  parseNum,
} from "../../lib/billing.js";

export default function BillsList({
  initialBills = [],
  onBillsChange,
  shopSettings = {},
  locale = "gu",
  t,
}) {
  const labels = t.billing || {};

  const [bills, setBills] = useState(initialBills);
  const [loadingBills, setLoadingBills] = useState(false);

  // Sync with parent list updates and refresh fresh bills from server on mount
  useEffect(() => {
    setBills(initialBills);
  }, [initialBills]);

  useEffect(() => {
    let active = true;
    async function refreshBills() {
      setLoadingBills(true);
      try {
        const res = await fetch("/api/owner/bills", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.ok && Array.isArray(data.bills)) {
          setBills(data.bills);
          if (onBillsChange) onBillsChange(data.bills);
        }
      } catch {
        // Keep current list on transient network error
      } finally {
        if (active) setLoadingBills(false);
      }
    }
    refreshBills();
    return () => {
      active = false;
    };
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [payFilter, setPayFilter] = useState("all");

  // Payment Modal State
  const [activePaymentBill, setActivePaymentBill] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // View / Print Bill Modal State
  const [viewBill, setViewBill] = useState(null);
  const [printPaperSize, setPrintPaperSize] = useState("a4"); // 'a4' or 'a5'

  // Notifications
  const [toastMsg, setToastMsg] = useState("");

  function showToast(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3500);
  }

  // Filter bills using pure filterBills from lib/billing.js
  const filteredBills = useMemo(() => {
    return filterBills(bills, {
      query: searchQuery,
      status: statusFilter,
      paymentStatus: payFilter,
    });
  }, [bills, searchQuery, statusFilter, payFilter]);

  // Handle inline job status change
  async function handleStatusChange(billId, newStatus) {
    try {
      // Optimistic update
      setBills((prev) => {
        const next = prev.map((b) => (b.id === billId ? { ...b, status: newStatus } : b));
        if (onBillsChange) onBillsChange(next);
        return next;
      });

      const res = await fetch(`/api/owner/bills/${billId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to update status");
      }

      showToast(labels.statusUpdated || "Status updated!");
    } catch (err) {
      alert(err.message || "Could not update status.");
    }
  }

  // Open Payment Dialog
  function openPaymentModal(bill) {
    setActivePaymentBill(bill);
    setPaymentAmount(String(bill.balance_amount || 0));
    setPaymentMode("cash");
    setPaymentNotes("");
  }

  // Submit Payment
  async function handleRecordPayment(e) {
    if (e) e.preventDefault();
    if (!activePaymentBill) return;

    const amt = parseNum(paymentAmount);
    if (amt <= 0) {
      alert("Please enter a valid amount.");
      return;
    }

    setSubmittingPayment(true);
    try {
      const res = await fetch(`/api/owner/bills/${activePaymentBill.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amt,
          mode: paymentMode,
          notes: paymentNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to record payment");
      }

      // Update local bills list with updated bill from server
      setBills((prev) => {
        const next = prev.map((b) => (b.id === data.bill.id ? data.bill : b));
        if (onBillsChange) onBillsChange(next);
        return next;
      });

      setActivePaymentBill(null);
      showToast(labels.paymentRecorded || "Payment recorded!");
    } catch (err) {
      alert(err.message || "Failed to save payment.");
    } finally {
      setSubmittingPayment(false);
    }
  }

  // Print helper
  function triggerPrint() {
    window.print();
  }

  // Format date helper
  function formatBillDate(dStr) {
    if (!dStr) return "—";
    try {
      const d = new Date(dStr);
      return d.toLocaleDateString(locale === "gu" ? "gu-IN" : "en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dStr;
    }
  }

  // Items short summary helper (e.g. "ચાંદલા કાર્ડ +2")
  function getItemsSummary(items = []) {
    if (!items || items.length === 0) return "—";
    const firstName =
      items[0].item_name_gu || items[0].name || items[0].item_name_en || "Item";
    if (items.length === 1) return firstName;
    return `${firstName} +${items.length - 1}`;
  }

  const shopName =
    locale === "gu"
      ? shopSettings.shop_name_gu || "ચામુંડા કોમ્પ્યુટર"
      : shopSettings.shop_name_en || "Chamunda Computer";
  const shopAddress =
    locale === "gu"
      ? shopSettings.address_gu || "મુ. રાછરડા, તા. કડી, જિ. મહેસાણા"
      : shopSettings.address_en || "At Rachharda, Ta. Kadi, Dist. Mehsana";
  const shopPhone = shopSettings.phone || "Mo. 99043 54899";

  return (
    <div>
      {/* Toast banner */}
      {toastMsg && (
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            backgroundColor: "var(--color-toner)",
            color: "#fff",
            padding: "10px 18px",
            borderRadius: "var(--radius-btn)",
            fontWeight: 700,
            fontSize: "0.875rem",
            zIndex: 9999,
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div
        className="sheet no-print"
        style={{
          backgroundColor: "var(--color-sheet)",
          padding: "14px 16px",
          outline: "2px solid var(--color-toner)",
          borderRadius: 0,
          marginBottom: "16px",
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          alignItems: "center",
        }}
      >
        {/* Search input */}
        <input
          type="search"
          placeholder={labels.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            flex: "1 1 240px",
            height: "40px",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            padding: "0 12px",
            fontSize: "0.875rem",
            backgroundColor: "#fff",
          }}
        />

        {/* Status filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            height: "40px",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            padding: "0 10px",
            fontSize: "0.8125rem",
            fontWeight: 600,
            backgroundColor: "#fff",
          }}
        >
          <option value="all">{labels.allStatuses}</option>
          {JOB_STATUSES.map((st) => (
            <option key={st} value={st}>
              {labels[`status_${st}`] || st}
            </option>
          ))}
        </select>

        {/* Payment filter */}
        <select
          value={payFilter}
          onChange={(e) => setPayFilter(e.target.value)}
          style={{
            height: "40px",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            padding: "0 10px",
            fontSize: "0.8125rem",
            fontWeight: 600,
            backgroundColor: "#fff",
          }}
        >
          <option value="all">{labels.allPayments}</option>
          <option value="due">{labels.paymentDue}</option>
          <option value="paid">{labels.paymentPaid}</option>
        </select>

        {/* Count badge */}
        <span
          style={{
            fontWeight: 700,
            fontSize: "0.875rem",
            marginLeft: "auto",
            backgroundColor: "var(--color-desk)",
            border: "1px solid var(--color-toner)",
            padding: "4px 10px",
          }}
        >
          {labels.billsCount
            ? labels.billsCount.replace("{n}", filteredBills.length)
            : `${filteredBills.length} bills`}
        </span>
      </div>

      {/* Bills Ledger Table */}
      <div
        className="sheet no-print"
        style={{
          backgroundColor: "var(--color-sheet)",
          outline: "2px solid var(--color-toner)",
          borderRadius: 0,
          overflowX: "auto",
        }}
      >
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
              <th style={{ padding: "10px 12px", width: "90px" }}>{labels.billNo}</th>
              <th style={{ padding: "10px 12px" }}>{labels.customerName}</th>
              <th style={{ padding: "10px 12px" }}>{labels.items}</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>{labels.totalAmount}</th>
              <th style={{ padding: "10px 12px" }}>{labels.balanceDue}</th>
              <th style={{ padding: "10px 12px" }}>{labels.jobStatus}</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredBills.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  style={{
                    padding: "36px 16px",
                    textAlign: "center",
                    color: "var(--color-muted)",
                  }}
                >
                  {labels.noBillsFound}
                </td>
              </tr>
            ) : (
              filteredBills.map((b) => {
                const bal = parseNum(b.balance_amount);
                const hasDue = bal > 0;

                return (
                  <tr
                    key={b.id}
                    style={{
                      borderBottom: "1px solid #000",
                    }}
                  >
                    {/* Bill No & Date */}
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                      <strong style={{ display: "block" }}>
                        {formatBillNo(b.bill_no)}
                      </strong>
                      <span style={{ fontSize: "0.75rem", color: "var(--color-muted)" }}>
                        {formatBillDate(b.created_at)}
                      </span>
                    </td>

                    {/* Customer */}
                    <td style={{ padding: "10px 12px" }}>
                      <strong style={{ display: "block" }}>
                        {b.customer_name || labels.walkinCustomer}
                      </strong>
                      {b.phone && (
                        <span style={{ fontSize: "0.75rem", color: "var(--color-muted)" }}>
                          {b.phone}
                        </span>
                      )}
                    </td>

                    {/* Items Summary */}
                    <td style={{ padding: "10px 12px", color: "var(--color-toner)" }}>
                      {getItemsSummary(b.items)}
                    </td>

                    {/* Total Amount */}
                    <td
                      style={{
                        padding: "10px 12px",
                        textAlign: "right",
                        fontWeight: 700,
                        fontFamily: "var(--font-display)",
                        fontSize: "1rem",
                      }}
                    >
                      ₹{b.total_amount}
                    </td>

                    {/* Payment / Balance */}
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                      {hasDue ? (
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 8px",
                            backgroundColor: "var(--color-riso-pink)",
                            border: "1px solid var(--color-toner)",
                            fontWeight: 700,
                            fontSize: "0.75rem",
                          }}
                        >
                          {labels.balanceDue} ₹{bal}
                        </span>
                      ) : (
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 8px",
                            backgroundColor: "rgba(0, 169, 92, 0.2)",
                            border: "1px solid var(--color-toner)",
                            color: "var(--color-riso-green)",
                            fontWeight: 700,
                            fontSize: "0.75rem",
                          }}
                        >
                          ✓ {labels.paymentPaid}
                        </span>
                      )}
                    </td>

                    {/* Inline Job Status */}
                    <td style={{ padding: "10px 12px" }}>
                      <select
                        value={b.status || "received"}
                        onChange={(e) => handleStatusChange(b.id, e.target.value)}
                        style={{
                          height: "32px",
                          border: "1px solid var(--color-toner)",
                          borderRadius: "4px",
                          padding: "0 6px",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor:
                            b.status === "ready"
                              ? "var(--color-riso-green)"
                              : b.status === "delivered"
                              ? "var(--color-desk)"
                              : "var(--color-sheet)",
                        }}
                      >
                        {JOB_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {labels[`status_${st}`] || st}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Actions */}
                    <td
                      style={{
                        padding: "10px 12px",
                        textAlign: "right",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <div
                        style={{
                          display: "inline-flex",
                          gap: "6px",
                          alignItems: "center",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setViewBill(b)}
                          style={{
                            height: "32px",
                            padding: "0 10px",
                            border: "1px solid var(--color-toner)",
                            borderRadius: "var(--radius-btn)",
                            backgroundColor: "var(--color-sheet)",
                            fontWeight: 600,
                            fontSize: "0.75rem",
                            cursor: "pointer",
                          }}
                        >
                          {labels.viewBill}
                        </button>

                        {hasDue && (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(b)}
                            style={{
                              height: "32px",
                              padding: "0 10px",
                              border: "1px solid var(--color-toner)",
                              borderRadius: "var(--radius-btn)",
                              backgroundColor: "var(--color-riso-yellow)",
                              fontWeight: 700,
                              fontSize: "0.75rem",
                              cursor: "pointer",
                            }}
                          >
                            + {labels.receivePayment}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Modal 1: Receive Payment Dialog ── */}
      {activePaymentBill && (
        <div
          className="no-print"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
          }}
        >
          <div
            className="sheet"
            style={{
              backgroundColor: "var(--color-sheet)",
              outline: "2px solid var(--color-toner)",
              borderRadius: 0,
              width: "100%",
              maxWidth: "460px",
              padding: "20px",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "2px solid var(--color-toner)",
                paddingBottom: "8px",
                marginBottom: "14px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700 }}>
                {labels.paymentModalTitle} (
                {formatBillNo(activePaymentBill.bill_no)})
              </h3>
              <button
                type="button"
                onClick={() => setActivePaymentBill(null)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "1.25rem",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                backgroundColor: "var(--color-desk)",
                padding: "10px",
                border: "1px solid var(--color-toner)",
                marginBottom: "14px",
                fontSize: "0.875rem",
              }}
            >
              <div>
                <strong>{activePaymentBill.customer_name}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
                <span>{labels.totalAmount}</span>
                <strong>₹{activePaymentBill.total_amount}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{labels.advancePaid}</span>
                <span>₹{activePaymentBill.paid_amount || 0}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "var(--color-error)",
                  fontWeight: 700,
                  borderTop: "1px dashed var(--color-toner)",
                  marginTop: "4px",
                  paddingTop: "2px",
                }}
              >
                <span>{labels.balanceDue}</span>
                <span>₹{activePaymentBill.balance_amount}</span>
              </div>
            </div>

            <form onSubmit={handleRecordPayment}>
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8125rem",
                    fontWeight: 700,
                    marginBottom: "4px",
                  }}
                >
                  {labels.amountToPay}
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  max={activePaymentBill.balance_amount}
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  style={{
                    width: "100%",
                    height: "40px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 10px",
                    fontWeight: 700,
                    fontSize: "1rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8125rem",
                    fontWeight: 700,
                    marginBottom: "4px",
                  }}
                >
                  {labels.payMode}
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  style={{
                    width: "100%",
                    height: "40px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 8px",
                    fontWeight: 600,
                    boxSizing: "border-box",
                  }}
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {labels[m] || m}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8125rem",
                    fontWeight: 700,
                    marginBottom: "4px",
                  }}
                >
                  {labels.notes}
                </label>
                <input
                  type="text"
                  placeholder="Optional reference / UTR..."
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  style={{
                    width: "100%",
                    height: "36px",
                    border: "1px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 8px",
                    fontSize: "0.8125rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="submit"
                  disabled={submittingPayment}
                  style={{
                    flex: 1,
                    height: "42px",
                    backgroundColor: "var(--color-riso-blue)",
                    color: "#fff",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    fontWeight: 700,
                    cursor: submittingPayment ? "wait" : "pointer",
                  }}
                >
                  {submittingPayment ? "Saving..." : labels.receivePayment}
                </button>
                <button
                  type="button"
                  onClick={() => setActivePaymentBill(null)}
                  style={{
                    height: "42px",
                    padding: "0 16px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    backgroundColor: "var(--color-sheet)",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal 2: View / Print Bill Dialog ── */}
      {viewBill && (
        <div
          className="printable-modal-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
            overflowY: "auto",
          }}
        >
          <div
            className="sheet printable-modal-sheet"
            style={{
              backgroundColor: "var(--color-sheet)",
              outline: "2px solid var(--color-toner)",
              borderRadius: 0,
              width: "100%",
              maxWidth: printPaperSize === "a5" ? "480px" : "640px",
              padding: "20px",
              boxSizing: "border-box",
              maxHeight: "92vh",
              overflowY: "auto",
            }}
          >
            {/* Top Toolbar */}
            <div
              className="no-print"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
                borderBottom: "2px solid var(--color-toner)",
                paddingBottom: "10px",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  onClick={() => setPrintPaperSize("a4")}
                  style={{
                    height: "32px",
                    padding: "0 10px",
                    border: "1.5px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    backgroundColor:
                      printPaperSize === "a4"
                        ? "var(--color-riso-yellow)"
                        : "var(--color-sheet)",
                    fontWeight: 700,
                    fontSize: "0.75rem",
                    cursor: "pointer",
                  }}
                >
                  {labels.printA4}
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPaperSize("a5")}
                  style={{
                    height: "32px",
                    padding: "0 10px",
                    border: "1.5px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    backgroundColor:
                      printPaperSize === "a5"
                        ? "var(--color-riso-yellow)"
                        : "var(--color-sheet)",
                    fontWeight: 700,
                    fontSize: "0.75rem",
                    cursor: "pointer",
                  }}
                >
                  {labels.printA5}
                </button>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={triggerPrint}
                  style={{
                    height: "34px",
                    padding: "0 16px",
                    backgroundColor: "var(--color-riso-blue)",
                    color: "#fff",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    fontWeight: 700,
                    fontSize: "0.8125rem",
                    cursor: "pointer",
                  }}
                >
                  🖨️ {labels.printBill}
                </button>
                <button
                  type="button"
                  onClick={() => setViewBill(null)}
                  style={{
                    height: "34px",
                    padding: "0 12px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    backgroundColor: "var(--color-sheet)",
                    fontWeight: 600,
                    fontSize: "0.8125rem",
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Clean Black-on-White Printable Paper */}
            <article
              className="printable-bill"
              style={{
                backgroundColor: "#FFFFFF",
                color: "#000000",
                outline: "2px solid #000000",
                border: "2px solid #000000",
                borderRadius: 0,
                padding: printPaperSize === "a5" ? "16px" : "24px",
                fontFamily: "var(--font-body)",
                fontSize: printPaperSize === "a5" ? "12px" : "13.5px",
                lineHeight: 1.5,
                boxSizing: "border-box",
              }}
            >
              {/* Ganesh Blessing */}
              <div
                style={{
                  textAlign: "center",
                  fontWeight: 700,
                  letterSpacing: "0.05em",
                  marginBottom: "4px",
                }}
              >
                {labels.ganeshShlok}
              </div>

              {/* Shop Header & Bill Meta */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  borderBottom: "2px solid #000",
                  paddingBottom: "8px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "var(--font-display)",
                      fontWeight: 700,
                      fontSize: printPaperSize === "a5" ? "1.125rem" : "1.375rem",
                      lineHeight: 1.2,
                    }}
                  >
                    {shopName}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#333", marginTop: "2px" }}>
                    {shopAddress}
                  </div>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700 }}>
                    {shopPhone}
                  </div>
                </div>

                <div style={{ textAlign: "right", flex: "none" }}>
                  <div
                    style={{
                      fontFamily: "var(--font-display)",
                      fontWeight: 700,
                      fontSize: "1.125rem",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {labels.billNo.toUpperCase()}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>
                    {formatBillNo(viewBill.bill_no)}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#444" }}>
                    {formatBillDate(viewBill.created_at)}
                  </div>
                </div>
              </div>

              {/* Customer Strip */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "8px",
                  padding: "8px 0",
                  borderBottom: "1px solid #000",
                }}
              >
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#555" }}>
                    {labels.customerLabel}
                  </span>{" "}
                  <strong>
                    {viewBill.customer_name || labels.walkinCustomer}
                  </strong>
                </div>

                {viewBill.phone && (
                  <div>
                    <span style={{ fontSize: "0.75rem", color: "#555" }}>
                      {labels.phoneLabel}
                    </span>{" "}
                    <strong>{viewBill.phone}</strong>
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div style={{ marginTop: "10px", minHeight: "100px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #000" }}>
                      <th style={{ textAlign: "left", padding: "6px 4px" }}>
                        {labels.itemCol}
                      </th>
                      <th style={{ textAlign: "right", padding: "6px 4px" }}>
                        {labels.qtyCol}
                      </th>
                      <th style={{ textAlign: "right", padding: "6px 4px" }}>
                        {labels.rateCol}
                      </th>
                      <th style={{ textAlign: "right", padding: "6px 4px" }}>
                        {labels.amountCol}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewBill.items || []).map((it, idx) => {
                      const lAmt =
                        it.amount || calcLineAmount(it.qty, it.rate, it.unit);
                      return (
                        <tr
                          key={it.id || idx}
                          style={{ borderBottom: "1px dashed #ccc" }}
                        >
                          <td style={{ padding: "6px 4px" }}>
                            <strong>
                              {it.item_name_gu || it.name || it.item_name_en}
                            </strong>
                            {it.description && (
                              <div style={{ fontSize: "0.75rem", color: "#555" }}>
                                {it.description}
                              </div>
                            )}
                          </td>
                          <td style={{ textAlign: "right", padding: "6px 4px" }}>
                            {it.qty} {it.unit}
                          </td>
                          <td style={{ textAlign: "right", padding: "6px 4px" }}>
                            ₹{it.rate}
                          </td>
                          <td
                            style={{
                              textAlign: "right",
                              padding: "6px 4px",
                              fontWeight: 700,
                            }}
                          >
                            ₹{lAmt}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals Section */}
              <div
                style={{
                  marginTop: "12px",
                  borderTop: "1px solid #000",
                  paddingTop: "6px",
                  marginLeft: "auto",
                  maxWidth: "240px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "3px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{labels.subtotal}</span>
                  <span>₹{viewBill.subtotal}</span>
                </div>

                {parseNum(viewBill.discount) > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>{labels.discountLabel}</span>
                    <span>- ₹{viewBill.discount}</span>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 700,
                    borderTop: "1px solid #000",
                    paddingTop: "2px",
                  }}
                >
                  <span>{labels.totalAmount}</span>
                  <span>₹{viewBill.total_amount}</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{labels.advancePaid}</span>
                  <span>₹{viewBill.paid_amount || 0}</span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 700,
                    borderTop: "1px dashed #000",
                    paddingTop: "2px",
                  }}
                >
                  <span>{labels.balanceDue}</span>
                  <span>₹{viewBill.balance_amount}</span>
                </div>
              </div>

              {/* Payment History Log (if any payments recorded) */}
              {viewBill.payments && viewBill.payments.length > 0 && (
                <div
                  style={{
                    marginTop: "12px",
                    borderTop: "1px solid #000",
                    paddingTop: "6px",
                    fontSize: "0.75rem",
                  }}
                >
                  <strong>{labels.paymentHistory}:</strong>
                  <ul style={{ margin: "4px 0 0", paddingLeft: "18px" }}>
                    {viewBill.payments.map((p, pIdx) => (
                      <li key={p.id || pIdx}>
                        ₹{p.amount} ({p.mode || "cash"}) on {formatBillDate(p.paid_at || p.created_at)}
                        {p.notes ? ` · ${p.notes}` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Footer */}
              <div
                style={{
                  marginTop: "14px",
                  borderTop: "1px solid #000",
                  paddingTop: "6px",
                  fontSize: "0.75rem",
                  color: "#333",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                }}
              >
                {viewBill.delivery_date && (
                  <div>
                    <strong>{labels.deliveryLabel}</strong> {viewBill.delivery_date}
                  </div>
                )}
                {viewBill.notes && (
                  <div>
                    <strong>{labels.notes}:</strong> {viewBill.notes}
                  </div>
                )}
                <div style={{ fontStyle: "italic", marginTop: "2px" }}>
                  {labels.terms}
                </div>
                <div
                  style={{
                    textAlign: "center",
                    fontWeight: 700,
                    marginTop: "4px",
                    fontSize: "0.8125rem",
                  }}
                >
                  {labels.thanks}
                </div>
              </div>
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
