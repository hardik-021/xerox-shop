"use client";

/**
 * components/owner/BillingDeskForm.js
 *
 * Owner Billing Desk: New Bill Form & Live Paper Preview + Bills List tab.
 * Implements Phase 9A & 9B requirements and Design.md:
 * - Flat desk #E9EAEC background.
 * - Crisp white sheet #FFFFFF with 2px solid black toner outlines.
 * - Hind Vadodara and Shrikhand typography.
 * - Interactive product chips for 10 default products.
 * - Dynamic line items with instant calcLineAmount.
 * - Subtotal, discount, advance, balance via calcBillTotals.
 * - Live Printable Bill preview matching Print_Shop_Billing_Desk.html.
 * - Window print triggers crisp black & white paper output (A4 / A5).
 * - Tabs between "New Bill" and "Bills List".
 * - Query parameter pre-filling (e.g. from online orders: ?name=...&phone=...).
 */
import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  calcLineAmount,
  calcBillTotals,
  validateBill,
  formatBillNo,
  DEFAULT_PRODUCTS,
  UNITS,
  JOB_STATUSES,
  PAYMENT_MODES,
} from "../../lib/billing.js";
import BillsList from "./BillsList.js";

function BillingDeskInner({
  initialProducts = DEFAULT_PRODUCTS,
  initialBills = [],
  shopSettings = {},
  locale = "gu",
  t,
}) {
  const labels = t.billing || {};
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState("new"); // "new" | "bills"
  const [bills, setBills] = useState(initialBills);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [items, setItems] = useState([]);
  const [discount, setDiscount] = useState("");
  const [advance, setAdvance] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [status, setStatus] = useState("received");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedBill, setSavedBill] = useState(null);

  // Auto-fill from query params (e.g. "Create bill from this order")
  useEffect(() => {
    if (!searchParams) return;
    const qName = searchParams.get("name");
    const qPhone = searchParams.get("phone");
    const qTab = searchParams.get("tab");

    if (qName) setCustomerName(qName);
    if (qPhone) setPhone(qPhone);
    if (qTab === "bills") setActiveTab("bills");
  }, [searchParams]);

  // Shop details with safe fallbacks
  const shopName =
    locale === "gu"
      ? shopSettings.shop_name_gu || "ચામુંડા કોમ્પ્યુટર"
      : shopSettings.shop_name_en || "Chamunda Computer";
  const shopAddress =
    locale === "gu"
      ? shopSettings.address_gu || "મુ. રાછરડા, તા. કડી, જિ. મહેસાણા"
      : shopSettings.address_en || "At Rachharda, Ta. Kadi, Dist. Mehsana";
  const shopPhone = shopSettings.phone || "Mo. 99043 54899";

  // Calculate live totals using pure lib/billing.js
  const totals = useMemo(() => {
    return calcBillTotals(items, discount, advance);
  }, [items, discount, advance]);

  // Quick-add product from chips
  function handleAddProduct(prod) {
    setItems((prev) => [
      ...prev,
      {
        id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        product_id: prod.id,
        name: locale === "gu" ? prod.gu : prod.en || prod.gu,
        desc: "",
        qty: prod.qty || 1,
        unit: prod.unit || "pc",
        rate: prod.rate || 0,
      },
    ]);
    setErrorMsg("");
    setSavedBill(null);
  }

  // Add custom blank item
  function handleAddCustomItem() {
    setItems((prev) => [
      ...prev,
      {
        id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        product_id: null,
        name: "",
        desc: "",
        qty: 1,
        unit: "pc",
        rate: 0,
      },
    ]);
    setErrorMsg("");
    setSavedBill(null);
  }

  function handleUpdateItem(id, field, value) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
    setSavedBill(null);
  }

  function handleRemoveItem(id) {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setSavedBill(null);
  }

  function handleClearForm() {
    setCustomerName("");
    setPhone("");
    setDeliveryDate("");
    setItems([]);
    setDiscount("");
    setAdvance("");
    setPaymentMode("cash");
    setStatus("received");
    setNotes("");
    setErrorMsg("");
    setSavedBill(null);
  }

  async function handleSaveBill(e) {
    if (e) e.preventDefault();
    setErrorMsg("");
    setSavedBill(null);

    const payload = {
      customer_name: customerName,
      phone,
      delivery_date: deliveryDate || null,
      status,
      notes,
      discount: Number(discount) || 0,
      advance: Number(advance) || 0,
      payment_mode: paymentMode,
      items: items.map((it) => ({
        product_id: it.product_id,
        item_name_gu: it.name,
        item_name_en: it.name,
        description: it.desc,
        qty: Number(it.qty) || 0,
        unit: it.unit || "pc",
        rate: Number(it.rate) || 0,
      })),
    };

    const validation = validateBill(payload);
    if (!validation.ok) {
      setErrorMsg(validation.errors.join(", "));
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/owner/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(payload),
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Server error (${res.status}): invalid response`);
      }

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `Failed to save bill (${res.status})`);
      }

      setSavedBill(data.bill);
      setBills((prev) => [data.bill, ...prev.filter((b) => b.id !== data.bill.id)]);
    } catch (err) {
      setErrorMsg(err.message || "Something went wrong saving the bill.");
    } finally {
      setSaving(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  function getUnitLabel(unitKey) {
    return labels[`unit_${unitKey}`] || unitKey;
  }

  function getUnitShort(unitKey) {
    return labels[`unit_${unitKey}_short`] || unitKey;
  }

  const todayStr = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const mon = String(d.getMonth() + 1).padStart(2, "0");
    const yr = d.getFullYear();
    return `${day}/${mon}/${yr}`;
  }, []);

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "16px" }}>
      {/* Print Specific CSS */}
      <style>{`
        @media print {
          body {
            background-color: #fff !important;
            color: #000 !important;
          }
          body::before {
            display: none !important;
          }
          #owner-nav-desk,
          #owner-nav-phone,
          .no-print {
            display: none !important;
          }
          #owner-main {
            margin: 0 !important;
            padding: 0 !important;
          }
          .printable-modal-backdrop {
            position: static !important;
            background: transparent !important;
            padding: 0 !important;
            display: block !important;
          }
          .printable-modal-sheet {
            outline: none !important;
            border: none !important;
            max-width: 100% !important;
            max-height: none !important;
            overflow: visible !important;
            padding: 0 !important;
          }
          .printable-bill-wrapper {
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .printable-bill {
            outline: 2px solid #000 !important;
            border: 2px solid #000 !important;
            box-shadow: none !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 24px !important;
            margin: 0 !important;
            page-break-inside: avoid;
          }
        }
      `}</style>

      {/* Header Bar */}
      <div
        className="no-print"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "12px",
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

        {/* Tab Switcher: New Bill vs Bills List */}
        <div style={{ display: "flex", gap: "6px" }}>
          <button
            type="button"
            onClick={() => setActiveTab("new")}
            style={{
              height: "38px",
              padding: "0 18px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                activeTab === "new"
                  ? "var(--color-riso-yellow)"
                  : "var(--color-sheet)",
              fontWeight: activeTab === "new" ? 700 : 500,
              fontSize: "0.875rem",
              cursor: "pointer",
            }}
          >
            {labels.tabNew}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("bills")}
            style={{
              height: "38px",
              padding: "0 18px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                activeTab === "bills"
                  ? "var(--color-riso-yellow)"
                  : "var(--color-sheet)",
              fontWeight: activeTab === "bills" ? 700 : 500,
              fontSize: "0.875rem",
              cursor: "pointer",
            }}
          >
            {labels.tabBills}
          </button>
        </div>
      </div>

      {/* ── TAB 2: BILLS LIST ── */}
      {activeTab === "bills" ? (
        <BillsList
          initialBills={bills}
          onBillsChange={setBills}
          shopSettings={shopSettings}
          locale={locale}
          t={t}
        />
      ) : (
        /* ── TAB 1: NEW BILL FORM & LIVE PREVIEW ── */
        <div>
          {/* Success banner if bill was saved */}
          {savedBill && (
            <div
              className="no-print"
              style={{
                backgroundColor: "var(--color-riso-yellow)",
                border: "2px solid var(--color-toner)",
                padding: "12px 16px",
                marginBottom: "16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div>
                <strong style={{ fontSize: "1rem" }}>
                  ✓ {labels.billSavedSuccess} (
                  {formatBillNo(savedBill.bill_no)})
                </strong>
                <span style={{ marginLeft: "8px", fontSize: "0.875rem" }}>
                  {savedBill.customer_name} · ₹{savedBill.total_amount}
                </span>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={handlePrint}
                  style={{
                    height: "36px",
                    padding: "0 16px",
                    backgroundColor: "var(--color-sheet)",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    fontWeight: 700,
                    fontSize: "0.875rem",
                    cursor: "pointer",
                  }}
                >
                  🖨️ {labels.printBill}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("bills")}
                  style={{
                    height: "36px",
                    padding: "0 14px",
                    backgroundColor: "var(--color-sheet)",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    cursor: "pointer",
                  }}
                >
                  {labels.tabBills} →
                </button>
              </div>
            </div>
          )}

          {/* Error banner */}
          {errorMsg && (
            <div
              className="no-print"
              style={{
                backgroundColor: "var(--color-riso-pink)",
                color: "#000",
                border: "2px solid var(--color-toner)",
                padding: "10px 14px",
                marginBottom: "16px",
                fontWeight: 700,
                fontSize: "0.875rem",
              }}
            >
              ⚠ {errorMsg}
            </div>
          )}

          {/* Form & Paper Preview Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
              gap: "24px",
              alignItems: "start",
            }}
          >
            {/* Form Column */}
            <form
              onSubmit={handleSaveBill}
              className="sheet no-print"
              style={{
                backgroundColor: "var(--color-sheet)",
                padding: "20px",
                outline: "2px solid var(--color-toner)",
                borderRadius: 0,
              }}
            >
              {/* Customer Info */}
              <div style={{ marginBottom: "20px" }}>
                <h2
                  style={{
                    fontSize: "1rem",
                    fontWeight: 700,
                    borderBottom: "2px solid var(--color-toner)",
                    paddingBottom: "6px",
                    margin: "0 0 12px",
                  }}
                >
                  1. {labels.customerInfo}
                </h2>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                    gap: "12px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8125rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      {labels.customerName}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={labels.customerNamePlaceholder}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      style={{
                        width: "100%",
                        height: "40px",
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        padding: "0 10px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8125rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      {labels.phone}
                    </label>
                    <input
                      type="tel"
                      placeholder={labels.phonePlaceholder}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      style={{
                        width: "100%",
                        height: "40px",
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        padding: "0 10px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8125rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      {labels.deliveryDate}
                    </label>
                    <input
                      type="date"
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      style={{
                        width: "100%",
                        height: "40px",
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        padding: "0 10px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Items Section */}
              <div style={{ marginBottom: "20px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "2px solid var(--color-toner)",
                    paddingBottom: "6px",
                    marginBottom: "10px",
                  }}
                >
                  <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: 0 }}>
                    2. {labels.items}
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddCustomItem}
                    style={{
                      height: "30px",
                      padding: "0 10px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      background: "var(--color-sheet)",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {labels.customItem}
                  </button>
                </div>

                <p
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--color-muted)",
                    margin: "0 0 8px",
                  }}
                >
                  {labels.pickItemHint}
                </p>

                {/* Product Chips */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
                    gap: "8px",
                    marginBottom: "14px",
                  }}
                >
                  {initialProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleAddProduct(p)}
                      style={{
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        backgroundColor: "var(--color-desk)",
                        padding: "6px 8px",
                        textAlign: "left",
                        cursor: "pointer",
                        lineHeight: 1.25,
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: "0.8125rem" }}>
                        {locale === "gu" ? p.gu : p.en || p.gu}
                      </div>
                      <div
                        style={{
                          fontSize: "0.6875rem",
                          color: "var(--color-muted)",
                          marginTop: "2px",
                        }}
                      >
                        ₹{p.rate} / {getUnitLabel(p.unit)}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Line Items */}
                {items.length === 0 ? (
                  <div
                    style={{
                      border: "2px dashed var(--color-toner)",
                      padding: "24px 16px",
                      textAlign: "center",
                      fontSize: "0.875rem",
                      color: "var(--color-muted)",
                      backgroundColor: "var(--color-desk)",
                    }}
                  >
                    {labels.noItems}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {items.map((item, idx) => {
                      const lineAmt = calcLineAmount(item.qty, item.rate, item.unit);
                      return (
                        <div
                          key={item.id}
                          style={{
                            border: "2px solid var(--color-toner)",
                            backgroundColor: "var(--color-desk)",
                            padding: "10px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              marginBottom: "8px",
                            }}
                          >
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: "0.8125rem",
                                width: "20px",
                              }}
                            >
                              #{idx + 1}
                            </span>
                            <input
                              type="text"
                              required
                              placeholder={labels.itemName}
                              value={item.name}
                              onChange={(e) =>
                                handleUpdateItem(item.id, "name", e.target.value)
                              }
                              style={{
                                flex: 1,
                                height: "36px",
                                border: "2px solid var(--color-toner)",
                                borderRadius: "4px",
                                padding: "0 8px",
                                boxSizing: "border-box",
                                fontWeight: 600,
                                fontSize: "0.875rem",
                                backgroundColor: "#fff",
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              title={labels.remove}
                              style={{
                                width: "32px",
                                height: "32px",
                                border: "2px solid var(--color-toner)",
                                borderRadius: "4px",
                                background: "var(--color-riso-pink)",
                                cursor: "pointer",
                                fontWeight: 700,
                              }}
                            >
                              ✕
                            </button>
                          </div>

                          <div style={{ marginBottom: "8px" }}>
                            <input
                              type="text"
                              placeholder={labels.itemDetails}
                              value={item.desc}
                              onChange={(e) =>
                                handleUpdateItem(item.id, "desc", e.target.value)
                              }
                              style={{
                                width: "100%",
                                height: "30px",
                                border: "1px solid var(--color-toner)",
                                borderRadius: "4px",
                                padding: "0 8px",
                                boxSizing: "border-box",
                                fontSize: "0.75rem",
                                backgroundColor: "#fff",
                              }}
                            />
                          </div>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1.2fr 1fr 1fr",
                              gap: "8px",
                              alignItems: "center",
                            }}
                          >
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "0.6875rem",
                                  fontWeight: 700,
                                  marginBottom: "2px",
                                }}
                              >
                                {labels.qty}
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={item.qty}
                                onChange={(e) =>
                                  handleUpdateItem(item.id, "qty", e.target.value)
                                }
                                style={{
                                  width: "100%",
                                  height: "34px",
                                  border: "2px solid var(--color-toner)",
                                  borderRadius: "4px",
                                  padding: "0 6px",
                                  boxSizing: "border-box",
                                  backgroundColor: "#fff",
                                  fontWeight: 700,
                                }}
                              />
                            </div>

                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "0.6875rem",
                                  fontWeight: 700,
                                  marginBottom: "2px",
                                }}
                              >
                                {labels.unit}
                              </label>
                              <select
                                value={item.unit}
                                onChange={(e) =>
                                  handleUpdateItem(item.id, "unit", e.target.value)
                                }
                                style={{
                                  width: "100%",
                                  height: "34px",
                                  border: "2px solid var(--color-toner)",
                                  borderRadius: "4px",
                                  padding: "0 4px",
                                  boxSizing: "border-box",
                                  backgroundColor: "#fff",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                }}
                              >
                                {Object.keys(UNITS).map((u) => (
                                  <option key={u} value={u}>
                                    {getUnitLabel(u)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "0.6875rem",
                                  fontWeight: 700,
                                  marginBottom: "2px",
                                }}
                              >
                                {labels.rate}
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={item.rate}
                                onChange={(e) =>
                                  handleUpdateItem(item.id, "rate", e.target.value)
                                }
                                style={{
                                  width: "100%",
                                  height: "34px",
                                  border: "2px solid var(--color-toner)",
                                  borderRadius: "4px",
                                  padding: "0 6px",
                                  boxSizing: "border-box",
                                  backgroundColor: "#fff",
                                  fontWeight: 700,
                                }}
                              />
                            </div>

                            <div style={{ textAlign: "right" }}>
                              <span
                                style={{
                                  display: "block",
                                  fontSize: "0.6875rem",
                                  color: "var(--color-muted)",
                                  marginBottom: "2px",
                                }}
                              >
                                {labels.amount}
                              </span>
                              <strong
                                style={{
                                  fontSize: "1rem",
                                  fontFamily: "var(--font-display)",
                                }}
                              >
                                ₹{lineAmt}
                              </strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment & Status */}
              <div style={{ marginBottom: "20px" }}>
                <h2
                  style={{
                    fontSize: "1rem",
                    fontWeight: 700,
                    borderBottom: "2px solid var(--color-toner)",
                    paddingBottom: "6px",
                    margin: "0 0 12px",
                  }}
                >
                  3. {labels.paymentAndStatus}
                </h2>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: "10px",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8125rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      {labels.discount}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      style={{
                        width: "100%",
                        height: "38px",
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        padding: "0 8px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8125rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      {labels.advance}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={advance}
                      onChange={(e) => setAdvance(e.target.value)}
                      style={{
                        width: "100%",
                        height: "38px",
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        padding: "0 8px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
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
                        height: "38px",
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        padding: "0 6px",
                        boxSizing: "border-box",
                        fontSize: "0.8125rem",
                        fontWeight: 600,
                      }}
                    >
                      {PAYMENT_MODES.map((m) => (
                        <option key={m} value={m}>
                          {labels[m] || m}
                        </option>
                      ))}
                    </select>
                  </div>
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
                    {labels.jobStatus}
                  </label>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {JOB_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatus(st)}
                        style={{
                          height: "34px",
                          padding: "0 10px",
                          border: "2px solid var(--color-toner)",
                          borderRadius: "var(--radius-btn)",
                          backgroundColor:
                            status === st
                              ? "var(--color-riso-yellow)"
                              : "var(--color-sheet)",
                          fontWeight: status === st ? 700 : 500,
                          fontSize: "0.75rem",
                          cursor: "pointer",
                        }}
                      >
                        {labels[`status_${st}`] || st}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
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
                  <textarea
                    rows={2}
                    placeholder={labels.notesPlaceholder}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    style={{
                      width: "100%",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      padding: "6px 8px",
                      boxSizing: "border-box",
                      fontSize: "0.8125rem",
                      resize: "vertical",
                    }}
                  />
                </div>
              </div>

              {/* Totals Summary */}
              <div
                style={{
                  borderTop: "2px solid var(--color-toner)",
                  paddingTop: "12px",
                  marginBottom: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  fontSize: "0.875rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{labels.subtotal}</span>
                  <span>₹{totals.subtotal}</span>
                </div>

                {totals.discount > 0 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      color: "var(--color-error)",
                    }}
                  >
                    <span>{labels.discountLabel}</span>
                    <span>- ₹{totals.discount}</span>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 700,
                    fontSize: "1.125rem",
                    borderTop: "1px dashed var(--color-toner)",
                    paddingTop: "4px",
                  }}
                >
                  <span>{labels.totalAmount}</span>
                  <span>₹{totals.total}</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{labels.advancePaid}</span>
                  <span>₹{totals.paid}</span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 700,
                    fontSize: "1rem",
                    color:
                      totals.balance > 0
                        ? "var(--color-toner)"
                        : "var(--color-riso-green)",
                    backgroundColor:
                      totals.balance > 0
                        ? "var(--color-riso-pink)"
                        : "rgba(0, 169, 92, 0.15)",
                    padding: "4px 8px",
                    border: "1px solid var(--color-toner)",
                    marginTop: "4px",
                  }}
                >
                  <span>{labels.balanceDue}</span>
                  <span>₹{totals.balance}</span>
                </div>
              </div>

              {/* Actions */}
              {errorMsg && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: "var(--color-riso-pink)",
                    color: "#000",
                    border: "2px solid var(--color-toner)",
                    padding: "8px 12px",
                    marginBottom: "12px",
                    fontWeight: 700,
                    fontSize: "0.8125rem",
                  }}
                >
                  ⚠ {errorMsg}
                </div>
              )}
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="submit"
                  disabled={saving}
                  className="hard-shadow"
                  style={{
                    flex: 1,
                    height: "46px",
                    backgroundColor: "var(--color-riso-blue)",
                    color: "#fff",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    fontWeight: 700,
                    fontSize: "0.9375rem",
                    cursor: saving ? "wait" : "pointer",
                  }}
                >
                  {saving ? labels.savingBill : labels.saveBill}
                </button>
                <button
                  type="button"
                  onClick={handleClearForm}
                  style={{
                    height: "46px",
                    padding: "0 18px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    backgroundColor: "var(--color-sheet)",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    cursor: "pointer",
                  }}
                >
                  {labels.clearForm}
                </button>
              </div>
            </form>

            {/* Paper Preview Column */}
            <div
              className="printable-bill-wrapper"
              style={{ position: "sticky", top: "16px" }}
            >
              <div
                className="no-print"
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: "1rem",
                  marginBottom: "8px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>{labels.livePreview}</span>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    backgroundColor: "var(--color-sheet)",
                    border: "1px solid var(--color-toner)",
                    padding: "2px 6px",
                  }}
                >
                  A4 / A5
                </span>
              </div>

              {/* Printable Article */}
              <article
                className="printable-bill"
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#000000",
                  outline: "2px solid #000000",
                  border: "2px solid #000000",
                  borderRadius: 0,
                  padding: "20px",
                  fontFamily: "var(--font-body)",
                  fontSize: "13.5px",
                  lineHeight: 1.5,
                  boxSizing: "border-box",
                }}
              >
                <div
                  style={{
                    textAlign: "center",
                    fontWeight: 700,
                    fontSize: "0.8125rem",
                    letterSpacing: "0.05em",
                    marginBottom: "6px",
                  }}
                >
                  {labels.ganeshShlok}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    borderBottom: "2px solid #000",
                    paddingBottom: "10px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "var(--font-display)",
                        fontWeight: 700,
                        fontSize: "1.25rem",
                        lineHeight: 1.2,
                      }}
                    >
                      {shopName}
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "#444",
                        marginTop: "2px",
                      }}
                    >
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
                    <div style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                      {savedBill ? formatBillNo(savedBill.bill_no) : "# ----"}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#555" }}>
                      {todayStr}
                    </div>
                  </div>
                </div>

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
                      {customerName.trim() ? customerName : labels.walkinCustomer}
                    </strong>
                  </div>

                  {phone && (
                    <div>
                      <span style={{ fontSize: "0.75rem", color: "#555" }}>
                        {labels.phoneLabel}
                      </span>{" "}
                      <strong>{phone}</strong>
                    </div>
                  )}
                </div>

                <div style={{ marginTop: "10px", minHeight: "120px" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "13px",
                    }}
                  >
                    <thead>
                      <tr style={{ borderBottom: "1px solid #000" }}>
                        <th
                          style={{
                            textAlign: "left",
                            padding: "6px 4px",
                            width: "40%",
                          }}
                        >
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
                      {items.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            style={{
                              textAlign: "center",
                              padding: "24px 0",
                              color: "#777",
                            }}
                          >
                            {labels.noItems}
                          </td>
                        </tr>
                      ) : (
                        items.map((it, idx) => {
                          const lAmt = calcLineAmount(it.qty, it.rate, it.unit);
                          return (
                            <tr
                              key={it.id || idx}
                              style={{ borderBottom: "1px dashed #ccc" }}
                            >
                              <td style={{ padding: "6px 4px" }}>
                                <strong>{it.name || labels.itemName}</strong>
                                {it.desc && (
                                  <div
                                    style={{ fontSize: "0.75rem", color: "#555" }}
                                  >
                                    {it.desc}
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
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    marginTop: "12px",
                    borderTop: "1px solid #000",
                    paddingTop: "8px",
                    marginLeft: "auto",
                    maxWidth: "260px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "3px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>{labels.subtotal}</span>
                    <span>₹{totals.subtotal}</span>
                  </div>

                  {totals.discount > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>{labels.discountLabel}</span>
                      <span>- ₹{totals.discount}</span>
                    </div>
                  )}

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontWeight: 700,
                      fontSize: "1rem",
                      borderTop: "1px solid #000",
                      paddingTop: "3px",
                    }}
                  >
                    <span>{labels.totalAmount}</span>
                    <span>₹{totals.total}</span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>{labels.advancePaid}</span>
                    <span>₹{totals.paid}</span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontWeight: 700,
                      borderTop: "1px dashed #000",
                      paddingTop: "3px",
                    }}
                  >
                    <span>{labels.balanceDue}</span>
                    <span>₹{totals.balance}</span>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: "16px",
                    borderTop: "1px solid #000",
                    paddingTop: "8px",
                    fontSize: "0.75rem",
                    color: "#333",
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
                  }}
                >
                  {deliveryDate && (
                    <div>
                      <strong>{labels.deliveryLabel}</strong> {deliveryDate}
                    </div>
                  )}
                  {paymentMode && totals.paid > 0 && (
                    <div>
                      <strong>{labels.modeLabel}</strong>{" "}
                      {labels[paymentMode] || paymentMode}
                    </div>
                  )}
                  {notes && (
                    <div>
                      <strong>{labels.notes}:</strong> {notes}
                    </div>
                  )}
                  <div style={{ marginTop: "4px", fontStyle: "italic" }}>
                    {labels.terms}
                  </div>
                  <div
                    style={{
                      textAlign: "center",
                      fontWeight: 700,
                      marginTop: "6px",
                      fontSize: "0.8125rem",
                    }}
                  >
                    {labels.thanks}
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BillingDeskForm(props) {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "24px", textAlign: "center" }}>
          Loading Billing Desk...
        </div>
      }
    >
      <BillingDeskInner {...props} />
    </Suspense>
  );
}
