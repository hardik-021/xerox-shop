"use client";

/**
 * components/renderers/PerPagePrintRenderer.js
 *
 * Connected renderer for pricing_mode: "per_page_print" (Xerox).
 * Handles:
 * - Real file upload via signed URL to private storage
 * - Automatic page counting (PDF through pdf-lib, image as 1 page)
 * - Refusal of files > 20 MB
 * - Hidden honeypot field
 * - Live price calculation
 * - Cash or UPI submission -> redirect to /order/[token]
 */
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import LiveSheetStack from "../LiveSheetStack.js";
import RateBoard from "../RateBoard.js";
import PriceSlip from "../PriceSlip.js";
import { calcPerPagePrint } from "../../lib/pricing.js";
import { odometer, isReducedMotion } from "../../lib/motion.js";

export default function PerPagePrintRenderer({ service, locale, t }) {
  const router = useRouter();
  const config = service.pricing_config || {};

  const [paperSize, setPaperSize] = useState("A4");
  const [colorMode, setColorMode] = useState("bw");
  const [sides, setSides] = useState("single");
  const [copies, setCopies] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [dispPageCount, setDispPageCount] = useState(1);
  const [isPaperDropped, setIsPaperDropped] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileId, setFileId] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Moment 2: Page count rolls up from 0 like an odometer in 500ms
  useEffect(() => {
    if (isReducedMotion()) {
      setDispPageCount(pageCount);
      return;
    }
    const cancel = odometer(setDispPageCount, dispPageCount, pageCount, 500);
    return () => cancel();
  }, [pageCount]);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [hpField, setHpField] = useState(""); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isRateBoardOpen, setIsRateBoardOpen] = useState(false);

  // Live price calculation
  const priceResult = calcPerPagePrint(config, {
    pages: pageCount,
    color_mode: colorMode,
    sides,
    copies,
    paper_size: paperSize,
  });

  const total = priceResult.total;

  async function processFile(file) {
    if (!file) return;

    setErrorMsg("");

    // 20 MB size check
    if (file.size > 20 * 1024 * 1024) {
      setErrorMsg(locale === "gu" ? "ફાઇલ ૨૦ MB કરતાં મોટી છે." : "File exceeds 20 MB limit.");
      return;
    }

    setUploading(true);
    setFileName(file.name);
    setIsPaperDropped(true);

    try {
      // 1. Get signed upload URL
      const urlRes = await fetch("/api/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type || "application/octet-stream",
          field_key: "xerox_file",
        }),
      });

      const urlData = await urlRes.json();
      if (!urlRes.ok) {
        setErrorMsg(urlData.error || "Upload initiation failed.");
        setUploading(false);
        return;
      }

      setFileId(urlData.file_id);

      // 2. Upload file directly to Supabase storage if upload_url returned
      if (urlData.upload_url) {
        await fetch(urlData.upload_url, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
      }

      // 3. Count pages
      if (file.type === "application/pdf") {
        const countRes = await fetch("/api/upload-url/count", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: urlData.path,
            mime_type: file.type,
          }),
        });

        const countData = await countRes.json();
        if (countRes.ok && countData.pages) {
          setPageCount(countData.pages);
        } else {
          setPageCount(1);
        }
      } else {
        // Image always counts as 1 page
        setPageCount(1);
      }
    } catch {
      setErrorMsg("Failed to upload file. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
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
          service_slug: "xerox",
          category_slug: "xerox-photo",
          customer_name: customerName,
          phone,
          payment_method: paymentMethod,
          print_options: {
            paper_size: paperSize,
            color_mode: colorMode,
            sides,
            copies,
            page_count: pageCount,
          },
          file_ids: fileId ? [fileId] : [],
          hp_field: hpField, // Honeypot
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Submission failed.");
        setSubmitting(false);
        return;
      }

      // Redirect to cash order status page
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
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "transform var(--t-fast) var(--ease-out)",
  });

  const slipItems = [
    {
      label: `${dispPageCount} ${t.xerox.summaryPages} (${colorMode === "color" ? t.xerox.color : t.xerox.bw}, ${sides === "double" ? t.xerox.doubleSide : t.xerox.singleSide})`,
      amount: `₹${total / copies}`,
    },
    {
      label: `${copies} ${t.xerox.summaryCopies} (${paperSize})`,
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

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
          borderBottom: "2px solid var(--color-toner)",
          paddingBottom: "12px",
        }}
      >
        <div>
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

        <button
          type="button"
          onClick={() => setIsRateBoardOpen(true)}
          className="tactile"
          style={{
            height: "40px",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            backgroundColor: "var(--color-riso-yellow)",
            color: "var(--color-toner)",
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "0.875rem",
            padding: "0 16px",
            cursor: "pointer",
          }}
        >
          {t.xerox.rateBoardBtn}
        </button>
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
          {/* Upload Tray (Moments 2 & 8: Drop, crop mark shift, marching dashes) */}
          <label
            className={`sheet ${isDragging ? "animate-marching-dash" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer?.files?.[0];
              if (file) processFile(file);
            }}
            style={{
              display: "block",
              position: "relative",
              border: "2px dashed var(--color-toner)",
              outline: "none",
              padding: "24px 16px",
              textAlign: "center",
              backgroundColor: "var(--color-sheet)",
              cursor: uploading ? "wait" : "pointer",
              overflow: "hidden",
            }}
          >
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              disabled={uploading}
              style={{ display: "none" }}
            />

            {/* Moment 8: Crop marks move 6px inward on drag over */}
            <span
              style={{
                position: "absolute",
                top: "6px",
                left: "6px",
                width: "12px",
                height: "12px",
                borderTop: "2px solid #000",
                borderLeft: "2px solid #000",
                transform: isDragging ? "translate(6px, 6px)" : "translate(0, 0)",
                transition: "transform var(--t-fast) var(--ease-out)",
              }}
            />
            <span
              style={{
                position: "absolute",
                top: "6px",
                right: "6px",
                width: "12px",
                height: "12px",
                borderTop: "2px solid #000",
                borderRight: "2px solid #000",
                transform: isDragging ? "translate(-6px, 6px)" : "translate(0, 0)",
                transition: "transform var(--t-fast) var(--ease-out)",
              }}
            />
            <span
              style={{
                position: "absolute",
                bottom: "6px",
                left: "6px",
                width: "12px",
                height: "12px",
                borderBottom: "2px solid #000",
                borderLeft: "2px solid #000",
                transform: isDragging ? "translate(6px, -6px)" : "translate(0, 0)",
                transition: "transform var(--t-fast) var(--ease-out)",
              }}
            />
            <span
              style={{
                position: "absolute",
                bottom: "6px",
                right: "6px",
                width: "12px",
                height: "12px",
                borderBottom: "2px solid #000",
                borderRight: "2px solid #000",
                transform: isDragging ? "translate(-6px, -6px)" : "translate(0, 0)",
                transition: "transform var(--t-fast) var(--ease-out)",
              }}
            />

            {/* Moment 2: Paper Feed animated sheet drop */}
            {isPaperDropped && (
              <div
                className="animate-paper-drop"
                style={{
                  position: "absolute",
                  top: "14px",
                  left: "50%",
                  width: "44px",
                  height: "58px",
                  backgroundColor: "var(--color-sheet)",
                  outline: "2px solid var(--color-toner)",
                  boxShadow: "2px 2px 0 var(--color-toner)",
                  pointerEvents: "none",
                  zIndex: 2,
                }}
              />
            )}

            <div style={{ position: "relative", zIndex: 3 }}>
              <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--color-toner)" }}>
                {uploading
                  ? (locale === "gu" ? "અપલોડ થઈ રહ્યું છે..." : "Uploading & counting pages...")
                  : fileName
                  ? `✓ ${fileName}`
                  : t.xerox.uploadTap}
              </div>
              <div style={{ fontSize: "0.8125rem", color: "var(--color-muted)", marginTop: "4px" }}>
                {fileName ? `${t.xerox.pagesDetected} ${dispPageCount}` : t.xerox.uploadLimits}
              </div>
            </div>
          </label>

          <div>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "8px" }}>
              {t.xerox.paperSize}
            </label>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                className="tactile"
                style={toggleBtnStyle(paperSize === "A4")}
                onClick={() => setPaperSize("A4")}
              >
                A4
              </button>
              <button
                type="button"
                className="tactile"
                style={toggleBtnStyle(paperSize === "A3")}
                onClick={() => setPaperSize("A3")}
              >
                A3
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "8px" }}>
              {t.xerox.colorMode}
            </label>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                className="tactile"
                style={toggleBtnStyle(colorMode === "bw")}
                onClick={() => setColorMode("bw")}
              >
                {t.xerox.bw}
              </button>
              <button
                type="button"
                className="tactile"
                style={toggleBtnStyle(colorMode === "color")}
                onClick={() => setColorMode("color")}
              >
                {t.xerox.color}
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "8px" }}>
              {t.xerox.sides}
            </label>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                className="tactile"
                style={toggleBtnStyle(sides === "single")}
                onClick={() => setSides("single")}
              >
                {t.xerox.singleSide}
              </button>
              <button
                type="button"
                className="tactile"
                style={toggleBtnStyle(sides === "double")}
                onClick={() => setSides("double")}
              >
                {t.xerox.doubleSide}
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "8px" }}>
              {t.xerox.copies}
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button
                type="button"
                className="tactile"
                onClick={() => setCopies(Math.max(1, copies - 1))}
                style={{
                  width: "48px",
                  height: "48px",
                  border: "2px solid var(--color-toner)",
                  borderRadius: "var(--radius-btn)",
                  background: "var(--color-sheet)",
                  fontWeight: 700,
                  fontSize: "1.25rem",
                  cursor: "pointer",
                }}
              >
                -
              </button>

              <span
                style={{
                  minWidth: "48px",
                  textAlign: "center",
                  fontFamily: "var(--font-display)",
                  fontSize: "1.5rem",
                }}
              >
                {copies}
              </span>

              <button
                type="button"
                className="tactile"
                onClick={() => setCopies(copies + 1)}
                style={{
                  width: "48px",
                  height: "48px",
                  border: "2px solid var(--color-toner)",
                  borderRadius: "var(--radius-btn)",
                  background: "var(--color-sheet)",
                  fontWeight: 700,
                  fontSize: "1.25rem",
                  cursor: "pointer",
                }}
              >
                +
              </button>
            </div>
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
          <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "12px" }}>
            <LiveSheetStack
              paperSize={paperSize}
              colorMode={colorMode}
              sides={sides}
              copies={copies}
            />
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

      <RateBoard
        isOpen={isRateBoardOpen}
        onClose={() => setIsRateBoardOpen(false)}
        config={config}
        t={t}
        locale={locale}
      />
    </div>
  );
}
