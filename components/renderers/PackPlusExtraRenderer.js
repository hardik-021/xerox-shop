"use client";

/**
 * components/renderers/PackPlusExtraRenderer.js
 *
 * Connected renderer for pricing_mode: "pack_plus_extra" (Passport photo).
 * - Real photo upload via signed URL
 * - Stepper (+4 / -4) from base 8 to max 40
 * - Honeypot field
 * - Submits cash order -> redirects to /order/[token]
 */
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PriceSlip from "../PriceSlip.js";
import { calcPackPlusExtra } from "../../lib/pricing.js";
import { odometer, isReducedMotion } from "../../lib/motion.js";

export default function PackPlusExtraRenderer({ service, locale, t }) {
  const router = useRouter();
  const config = service.pricing_config || {
    base_qty: 8,
    base_price: 50,
    step_qty: 4,
    step_price: 30,
    max_qty: 40,
  };

  const [qty, setQty] = useState(config.base_qty || 8);
  const [dispQty, setDispQty] = useState(config.base_qty || 8);
  const [fileName, setFileName] = useState("");
  const [fileId, setFileId] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Moment 10: Count rolls like an odometer on quantity change
  useEffect(() => {
    if (isReducedMotion()) {
      setDispQty(qty);
      return;
    }
    const cancel = odometer(setDispQty, dispQty, qty, 300);
    return () => cancel();
  }, [qty]);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [hpField, setHpField] = useState(""); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const priceResult = calcPackPlusExtra(config, { qty });
  const total = priceResult.total;

  function stepDown() {
    const next = qty - (config.step_qty || 4);
    if (next >= (config.base_qty || 8)) setQty(next);
  }

  function stepUp() {
    const next = qty + (config.step_qty || 4);
    if (next <= (config.max_qty || 40)) setQty(next);
  }

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");
    if (file.size > 20 * 1024 * 1024) {
      setErrorMsg(locale === "gu" ? "ફોટો ૨૦ MB કરતાં મોટો છે." : "Photo exceeds 20 MB limit.");
      return;
    }

    setUploading(true);
    setFileName(file.name);
    setPhotoPreviewUrl(URL.createObjectURL(file));

    try {
      const urlRes = await fetch("/api/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type || "image/jpeg",
          field_key: "photo_file",
        }),
      });

      const urlData = await urlRes.json();
      if (!urlRes.ok) {
        setErrorMsg(urlData.error || "Upload failed.");
        setUploading(false);
        return;
      }

      setFileId(urlData.file_id);

      if (urlData.upload_url) {
        await fetch(urlData.upload_url, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
      }
    } catch {
      setErrorMsg("Failed to upload photo.");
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
          service_slug: "passport-photo",
          category_slug: "xerox-photo",
          customer_name: customerName,
          phone,
          payment_method: paymentMethod,
          quantity: qty,
          file_ids: fileId ? [fileId] : [],
          hp_field: hpField,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Submission failed.");
        setSubmitting(false);
        return;
      }

      router.push(`/order/${data.token}`);
    } catch {
      setErrorMsg("Failed to place order.");
      setSubmitting(false);
    }
  }

  const toggleBtnStyle = (active) => ({
    flex: 1,
    height: "48px",
    border: "2px solid var(--color-toner)",
    borderRadius: "var(--radius-btn)",
    backgroundColor: active ? "var(--color-riso-blue)" : "var(--color-sheet)",
    color: active ? "#FFFFFF" : "var(--color-toner)",
    fontFamily: "var(--font-body)",
    fontWeight: 700,
    fontSize: "0.9375rem",
    cursor: "pointer",
  });

  const slipItems = [
    {
      label: `${qty} ${t.passport.photosCount}`,
      amount: `₹${total}`,
    },
  ];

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
              accept="image/*"
              onChange={handlePhotoChange}
              disabled={uploading}
              style={{ display: "none" }}
            />

            <span style={{ position: "absolute", top: "6px", left: "6px", width: "12px", height: "12px", borderTop: "2px solid #000", borderLeft: "2px solid #000" }} />
            <span style={{ position: "absolute", top: "6px", right: "6px", width: "12px", height: "12px", borderTop: "2px solid #000", borderRight: "2px solid #000" }} />
            <span style={{ position: "absolute", bottom: "6px", left: "6px", width: "12px", height: "12px", borderBottom: "2px solid #000", borderLeft: "2px solid #000" }} />
            <span style={{ position: "absolute", bottom: "6px", right: "6px", width: "12px", height: "12px", borderBottom: "2px solid #000", borderRight: "2px solid #000" }} />

            <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--color-toner)" }}>
              {uploading
                ? (locale === "gu" ? "ફોટો અપલોડ થઈ રહ્યો છે..." : "Uploading photo...")
                : fileName
                ? `✓ ${fileName}`
                : t.passport.uploadTitle}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "var(--color-muted)", marginTop: "4px" }}>
              {t.passport.uploadSubtitle}
            </div>
          </label>

          <div className="sheet" style={{ padding: "16px", backgroundColor: "var(--color-sheet)" }}>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "8px" }}>
              {t.passport.quantityTitle}
            </label>

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button
                type="button"
                className="tactile"
                onClick={stepDown}
                disabled={qty <= config.base_qty}
                style={{
                  width: "56px",
                  height: "48px",
                  border: "2px solid var(--color-toner)",
                  borderRadius: "var(--radius-btn)",
                  background: qty <= config.base_qty ? "var(--color-desk)" : "var(--color-sheet)",
                  fontWeight: 700,
                  fontSize: "1rem",
                  cursor: qty <= config.base_qty ? "not-allowed" : "pointer",
                }}
              >
                -4
              </button>

              <div style={{ flex: 1, textAlign: "center" }}>
                <span style={{ fontFamily: "var(--font-display)", fontSize: "2rem", display: "block", lineHeight: 1 }}>
                  {dispQty}
                </span>
                <span style={{ fontSize: "0.75rem", color: "var(--color-muted)" }}>
                  {t.passport.photosCount}
                </span>
              </div>

              <button
                type="button"
                className="tactile"
                onClick={stepUp}
                disabled={qty >= config.max_qty}
                style={{
                  width: "56px",
                  height: "48px",
                  border: "2px solid var(--color-toner)",
                  borderRadius: "var(--radius-btn)",
                  background: qty >= config.max_qty ? "var(--color-desk)" : "var(--color-sheet)",
                  fontWeight: 700,
                  fontSize: "1rem",
                  cursor: qty >= config.max_qty ? "not-allowed" : "pointer",
                }}
              >
                +4
              </button>
            </div>

            <p style={{ margin: "12px 0 0", fontSize: "0.8125rem", color: "var(--color-muted)", textAlign: "center" }}>
              {t.passport.stepHelp}
            </p>
          </div>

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

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "6px" }}>
                  {t.service.paymentChoice}
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    style={toggleBtnStyle(paymentMethod === "cash")}
                    onClick={() => setPaymentMethod("cash")}
                  >
                    {t.service.payCash}
                  </button>
                  <button
                    type="button"
                    style={toggleBtnStyle(paymentMethod === "upi")}
                    onClick={() => setPaymentMethod("upi")}
                  >
                    {t.service.payUpi}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="sheet" style={{ padding: "16px", backgroundColor: "var(--color-sheet)" }}>
            <div style={{ fontWeight: 700, fontSize: "0.875rem", marginBottom: "12px", color: "var(--color-toner)" }}>
              {t.passport.sheetPreviewTitle} ({qty} {t.passport.photosCount})
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "8px",
                padding: "12px",
                border: "2px solid var(--color-toner)",
                backgroundColor: "var(--color-desk)",
                minHeight: "220px",
              }}
            >
              {/* Moment 10: Each +4 adds 4 boxes popping in 60ms apart, scaling 0.8 to 1 */}
              {Array.from({ length: qty }).map((_, idx) => (
                <div
                  key={idx}
                  className="animate-photo-box"
                  style={{
                    aspectRatio: "35 / 45",
                    border: "1.5px solid var(--color-toner)",
                    backgroundColor: "var(--color-sheet)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.625rem",
                    fontWeight: 700,
                    color: "var(--color-toner)",
                    overflow: "hidden",
                    animationDelay: `${(idx % 4) * 60}ms`,
                  }}
                >
                  {photoPreviewUrl ? (
                    <img src={photoPreviewUrl} alt="print preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    idx + 1
                  )}
                </div>
              ))}
            </div>
          </div>

          <PriceSlip
            items={slipItems}
            total={total}
            isEstimate={false}
            buttonLabel={submitting ? (locale === "gu" ? "ઓર્ડર થઈ રહ્યો છે..." : "Placing order...") : t.service.placeOrder}
            buttonDisabled={submitting || uploading}
            onButtonClick={handleSubmit}
            t={t}
            locale={locale}
          />
        </div>
      </div>
    </div>
  );
}
