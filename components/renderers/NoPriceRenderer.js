"use client";

/**
 * components/renderers/NoPriceRenderer.js
 *
 * Connected renderer for pricing_mode: "no_price" (Banner, Visiting card, Pamphlet).
 * - Dynamic custom fields from service.fields
 * - Real file upload (up to 3 files)
 * - Honeypot check
 * - Submits request -> opens RequestPopup
 */
import { useState } from "react";
import PriceSlip from "../PriceSlip.js";
import RequestPopup from "../RequestPopup.js";

export default function NoPriceRenderer({ service, locale, t, previewOnly = false }) {
  const fields = service.fields || [];
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [customAnswers, setCustomAnswers] = useState({});
  const [fileIds, setFileIds] = useState([]);
  const [fileNames, setFileNames] = useState([]);
  const [uploading, setUploading] = useState(false);

  const [hpField, setHpField] = useState(""); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [submittedToken, setSubmittedToken] = useState(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  function handleFieldChange(key, val) {
    setCustomAnswers((prev) => ({ ...prev, [key]: val }));
  }

  async function handleFileChange(e) {
    if (previewOnly) return;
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
            field_key: "design_files",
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
      setErrorMsg("Failed to upload files.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit() {
    if (previewOnly) {
      alert(locale === "gu" ? "આ લાઈવ પ્રિવ્યુ છે. સેવા સેવ કર્યા પછી ગ્રાહક સબમિટ કરી શકશે." : "This is a live preview.");
      return;
    }

    setErrorMsg("");

    // Validate required custom fields
    for (const f of fields) {
      if (f.required) {
        const val = customAnswers[f.key];
        if (f.type !== "file" && (!val || String(val).trim() === "")) {
          setErrorMsg(locale === "gu" ? `${f.label_gu} ફરજિયાત છે.` : `${f.label_en || f.label_gu} is required.`);
          return;
        }
      }
    }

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
      const answersPayload = {
        ...customAnswers,
        note: note.trim() || undefined,
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_slug: service.slug,
          category_slug: service.category?.slug || "print",
          customer_name: customerName,
          phone,
          answers: answersPayload,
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

      setSubmittedToken(data.token);
      setIsPopupOpen(true);
    } catch {
      setErrorMsg("Failed to send details.");
    } finally {
      setSubmitting(false);
    }
  }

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
          <div
            className="sheet"
            style={{
              padding: "12px 16px",
              backgroundColor: "var(--color-riso-yellow)",
              fontSize: "0.875rem",
              fontWeight: 600,
              color: "var(--color-toner)",
            }}
          >
            {t.simpleRequest.noPriceNotice}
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
                ? (locale === "gu" ? "અપલોડ થઈ રહ્યું છે..." : "Uploading...")
                : fileNames.length > 0
                ? `✓ ${fileNames.length} ${locale === "gu" ? "ફાઇલ પસંદ થઈ" : "files selected"}`
                : t.simpleRequest.uploadFiles}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "var(--color-muted)", marginTop: "4px" }}>
              PDF, JPG, PNG (મહત્તમ ૩ ફાઇલ)
            </div>
          </label>

          {/* Custom Dynamic Fields */}
          {fields.map((field) => {
            const label = locale === "gu" ? field.label_gu : (field.label_en || field.label_gu);
            const val = customAnswers[field.key] || "";

            return (
              <div key={field.key} className="sheet" style={{ padding: "16px", backgroundColor: "var(--color-sheet)" }}>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "6px" }}>
                  {label} {field.required && "*"}
                </label>

                {field.type === "textarea" && (
                  <textarea
                    rows={3}
                    required={field.required}
                    value={val}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    style={{
                      width: "100%",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      padding: "10px 12px",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.9375rem",
                      boxSizing: "border-box",
                      resize: "vertical",
                    }}
                  />
                )}

                {field.type === "select" && (
                  <select
                    required={field.required}
                    value={val}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    style={{
                      width: "100%",
                      height: "48px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      padding: "0 12px",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.9375rem",
                      backgroundColor: "var(--color-sheet)",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="">{locale === "gu" ? "પસંદ કરો..." : "Select..."}</option>
                    {(Array.isArray(field.choices) ? field.choices : []).map((ch, cIdx) => {
                      const chVal = typeof ch === "string" ? ch : (ch.value || ch.label);
                      const chLabel = typeof ch === "string" ? ch : (ch.label || ch.value);
                      return (
                        <option key={cIdx} value={chVal}>
                          {chLabel}
                        </option>
                      );
                    })}
                  </select>
                )}

                {field.type === "number" && (
                  <input
                    type="number"
                    required={field.required}
                    value={val}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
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
                )}

                {field.type === "text" && (
                  <input
                    type="text"
                    required={field.required}
                    value={val}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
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
                )}
              </div>
            );
          })}

          <div className="sheet" style={{ padding: "16px", backgroundColor: "var(--color-sheet)" }}>
            <label style={{ display: "block", fontWeight: 700, fontSize: "0.875rem", marginBottom: "6px" }}>
              {t.simpleRequest.notes}
            </label>
            <textarea
              rows={4}
              placeholder={t.simpleRequest.notesPlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              style={{
                width: "100%",
                border: "2px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                padding: "10px 12px",
                fontFamily: "var(--font-body)",
                fontSize: "0.9375rem",
                boxSizing: "border-box",
                resize: "vertical",
              }}
            />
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
            </div>
          </div>
        </div>

        <div>
          <PriceSlip
            items={[]}
            total={0}
            isEstimate={false}
            isFreeRequest={true}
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
        isEstimate={false}
        locale={locale}
      />
    </div>
  );
}
