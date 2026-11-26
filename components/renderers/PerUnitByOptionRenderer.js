"use client";

/**
 * components/renderers/PerUnitByOptionRenderer.js
 *
 * Connected renderer for pricing_mode: "per_unit_by_option" (Wedding invitation, Shraddhanjali card).
 * - Fixed size cards
 * - Real draft upload (up to 5 files)
 * - Honeypot check
 * - Submits request -> displays RequestPopup
 */
import { useState } from "react";
import PriceSlip from "../PriceSlip.js";
import RequestPopup from "../RequestPopup.js";
import { calcPerUnitByOption } from "../../lib/pricing.js";

export default function PerUnitByOptionRenderer({ service, locale, t }) {
  const options = service.options || [];
  const config = service.pricing_config || { min_qty: 1, max_qty: 10000 };

  const [selectedOptionId, setSelectedOptionId] = useState(options[0]?.id || "");
  const [qty, setQty] = useState(100);
  const [fileIds, setFileIds] = useState([]);
  const [fileNames, setFileNames] = useState([]);
  const [uploading, setUploading] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [hpField, setHpField] = useState(""); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [submittedToken, setSubmittedToken] = useState(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const selectedOption = options.find((o) => o.id === selectedOptionId) || options[0];

  const priceResult = selectedOption
    ? calcPerUnitByOption(config, selectedOption, { qty: Number(qty) || 1 })
    : { total: 0, is_estimate: false };

  const total = priceResult.total;
  const isEstimate = priceResult.is_estimate;

  async function handleFileChange(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (files.length > 5) {
      setErrorMsg(locale === "gu" ? "મહત્તમ ૫ ફાઇલ અપલોડ કરી શકાય." : "Maximum 5 files allowed.");
      return;
    }

    setUploading(true);
    setErrorMsg("");

    const newIds = [];
    const newNames = [];

    try {
      for (const file of files) {
        if (file.size > 20 * 1024 * 1024) {
          setErrorMsg(locale === "gu" ? `${file.name} ૨૦ MB કરતાં મોટી છે.` : `${file.name} exceeds 20 MB limit.`);
          setUploading(false);
          return;
        }

        const urlRes = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_name: file.name,
            file_size: file.size,
            mime_type: file.type || "application/octet-stream",
            field_key: "draft_files",
          }),
        });

        const urlData = await urlRes.json();
        if (urlRes.ok && urlData.file_id) {
          newIds.push(urlData.file_id);
          newNames.push(file.name);

          if (urlData.upload_url) {
            await fetch(urlData.upload_url, {
              method: "PUT",
              headers: { "Content-Type": file.type },
              body: file,
            });
          }
        }
      }

      setFileIds(newIds);
      setFileNames(newNames);
    } catch {
      setErrorMsg("Failed to upload draft files.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit() {
    setErrorMsg("");

    if (!customerName.trim()) {
      setErrorMsg(locale === "gu" ? "તમારું નામ લખો" : "Please enter your name");
      return;
    }
    if (!phone.trim()) {
      setErrorMsg(locale === "gu" ? "મોબાઈલ નંબર લખો" : "Please enter your mobile number");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_slug: service.slug,
          category_slug: service.category?.slug || "cards",
          customer_name: customerName,
          phone,
          option_id: selectedOptionId,
          quantity: qty,
          file_ids: fileIds,
          hp_field: hpField,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Submission failed.");
        setSubmitting(false);
        return;
      }

      // Show details sent popup with reference number
      setSubmittedToken(data.token);
      setIsPopupOpen(true);
    } catch {
      setErrorMsg("Failed to send details.");
    } finally {
      setSubmitting(false);
    }
  }

  const slipItems = selectedOption
    ? [
        {
          label: `${qty} × ${locale === "gu" ? selectedOption.name_gu : selectedOption.name_en || selectedOption.name_gu}`,
          amount: selectedOption.price_is_from
            ? `${locale === "gu" ? "રૂ. " : "from Rs "}${selectedOption.unit_price} / card`
            : `₹${selectedOption.unit_price} / card`,
        },
      ]
    : [];

  return (
    <div>
      <input
        type="text"
        name="hp_field"
        value={hpField}
        onChange={(e) => setHpField(e.target.value)}
        style={{ display: "none" }}
        tabIndex={-1}
        autoComplete="off"
      />

      <div style={{ marginBottom: "20px", borderBottom: "2px solid var(--color-toner)", paddingBottom: "12px" }}>
        <h1
          style={{
            fontFamily: locale === "gu" ? "var(--font-body)" : "var(--font-display)",
            fontWeight: 700,
            fontSize: "1.75rem",
            margin: 0,
            color: "var(--color-toner)",
          }}
        >
          {locale === "gu" ? service.name_gu : service.name_en || service.name_gu}
        </h1>
        <p style={{ margin: "4px 0 0", color: "var(--color-muted)", fontSize: "0.9375rem" }}>
          {locale === "gu" ? service.description_gu : service.description_en || service.description_gu}
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          style={{
            backgroundColor: "var(--color-sheet)",
            border: "2px solid var(--color-error)",
            color: "var(--color-error)",
            padding: "12px 16px",
            marginBottom: "20px",
            fontWeight: 700,
            fontSize: "0.875rem",
          }}
        >
          {errorMsg}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "24px",
          alignItems: "start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.9375rem", marginBottom: "10px" }}>
              {t.cards.chooseSize}
            </label>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {options.map((opt) => {
                const isSelected = opt.id === selectedOptionId;
                const optName = locale === "gu" ? opt.name_gu : opt.name_en || opt.name_gu;

                return (
                  <div
                    key={opt.id}
                    onClick={() => setSelectedOptionId(opt.id)}
                    className="tactile"
                    style={{
                      position: "relative",
                      border: isSelected ? "4px solid var(--color-riso-blue)" : "2px solid var(--color-toner)",
                      backgroundColor: "var(--color-sheet)",
                      padding: "12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "16px",
                      boxSizing: "border-box",
                      transition: "transform var(--t-fast) var(--ease-out)",
                    }}
                  >
                    {isSelected && (
                      <span
                        style={{
                          position: "absolute",
                          top: 0,
                          right: 0,
                          width: "12px",
                          height: "12px",
                          backgroundColor: "var(--color-riso-blue)",
                        }}
                      />
                    )}

                    <div
                      style={{
                        width: "64px",
                        height: "64px",
                        border: "2px solid var(--color-toner)",
                        backgroundColor: "var(--color-desk)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="18" height="18" rx="0" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--color-toner)" }}>
                        {optName}
                      </div>
                      <div style={{ fontSize: "0.875rem", color: "var(--color-muted)", marginTop: "2px" }}>
                        {opt.price_is_from
                          ? `${locale === "gu" ? "રૂ. " : "from Rs "}${opt.unit_price} ${t.cards.perCard}`
                          : `₹${opt.unit_price} ${t.cards.perCard}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sheet" style={{ padding: "16px", backgroundColor: "var(--color-sheet)" }}>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "6px" }}>
              {t.cards.cardCount}
            </label>
            <input
              type="number"
              min={config.min_qty || 1}
              max={config.max_qty || 10000}
              value={qty}
              onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
              style={{
                width: "100%",
                height: "48px",
                border: "2px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                padding: "0 12px",
                fontFamily: "var(--font-body)",
                fontSize: "1.125rem",
                boxSizing: "border-box",
              }}
            />
          </div>

          <label
            className="sheet"
            style={{
              display: "block",
              position: "relative",
              border: "2px dashed var(--color-toner)",
              outline: "none",
              padding: "24px 16px",
              textAlign: "center",
              backgroundColor: "var(--color-sheet)",
              cursor: uploading ? "wait" : "pointer",
            }}
          >
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              disabled={uploading}
              style={{ display: "none" }}
            />

            <span style={{ position: "absolute", top: "6px", left: "6px", width: "12px", height: "12px", borderTop: "2px solid #000", borderLeft: "2px solid #000" }} />
            <span style={{ position: "absolute", top: "6px", right: "6px", width: "12px", height: "12px", borderTop: "2px solid #000", borderRight: "2px solid #000" }} />
            <span style={{ position: "absolute", bottom: "6px", left: "6px", width: "12px", height: "12px", borderBottom: "2px solid #000", borderLeft: "2px solid #000" }} />
            <span style={{ position: "absolute", bottom: "6px", right: "6px", width: "12px", height: "12px", borderBottom: "2px solid #000", borderRight: "2px solid #000" }} />

            <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--color-toner)" }}>
              {uploading
                ? (locale === "gu" ? "અપલોડ થઈ રહ્યું છે..." : "Uploading drafts...")
                : fileNames.length > 0
                ? `✓ ${fileNames.length} ${locale === "gu" ? "ફાઇલ પસંદ થઈ" : "files selected"}`
                : t.cards.draftUploadTap}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "var(--color-muted)", marginTop: "4px" }}>
              {t.cards.draftUploadTitle}
            </div>
          </label>

          <div className="sheet" style={{ padding: "16px", backgroundColor: "var(--color-sheet)" }}>
            <h3 style={{ margin: "0 0 12px", fontSize: "1rem", fontWeight: 700 }}>
              {t.service.customerDetails}
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "4px" }}>
                  {t.service.customerName} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={t.service.namePlaceholder}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  style={{
                    width: "100%",
                    height: "48px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 12px",
                    fontFamily: "var(--font-body)",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "4px" }}>
                  {t.service.customerPhone} *
                </label>
                <input
                  type="tel"
                  required
                  placeholder={t.service.phonePlaceholder}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{
                    width: "100%",
                    height: "48px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 12px",
                    fontFamily: "var(--font-body)",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <PriceSlip
            items={slipItems}
            total={total}
            isEstimate={isEstimate}
            buttonLabel={submitting ? (locale === "gu" ? "મોકલાઈ રહ્યું છે..." : "Sending...") : t.service.sendDetails}
            buttonDisabled={submitting || uploading}
            onButtonClick={handleSubmit}
            t={t}
            locale={locale}
          />
        </div>
      </div>

      <RequestPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        token={submittedToken}
        isEstimate={isEstimate}
        locale={locale}
      />
    </div>
  );
}
