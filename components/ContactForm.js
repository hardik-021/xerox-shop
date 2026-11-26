"use client";

/**
 * components/ContactForm.js
 *
 * Connected client contact form for the home page.
 * Submits to /api/orders with is_contact: true and opens RequestPopup.
 * Includes hidden honeypot field.
 */
import { useState } from "react";
import RequestPopup from "./RequestPopup.js";

export default function ContactForm({ locale, t }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [work, setWork] = useState("");
  const [hpField, setHpField] = useState(""); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedToken, setSubmittedToken] = useState(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim()) {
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
          is_contact: true,
          customer_name: name,
          phone,
          answers: { work_details: work },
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
      setName("");
      setPhone("");
      setWork("");
    } catch {
      setErrorMsg("Failed to send inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {/* Honeypot hidden input */}
        <input
          type="text"
          name="hp_field"
          value={hpField}
          onChange={(e) => setHpField(e.target.value)}
          style={{ display: "none" }}
          tabIndex={-1}
          autoComplete="off"
        />

        {errorMsg && (
          <div
            role="alert"
            style={{
              color: "var(--color-error)",
              fontSize: "0.8125rem",
              fontWeight: 700,
            }}
          >
            {errorMsg}
          </div>
        )}

        <div>
          <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
            {t.home.contactName} *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              width: "100%",
              height: "44px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              padding: "0 12px",
              fontFamily: "var(--font-body)",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
            {t.home.contactPhone} *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{
              width: "100%",
              height: "44px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              padding: "0 12px",
              fontFamily: "var(--font-body)",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
            {t.home.contactWork}
          </label>
          <textarea
            rows={3}
            value={work}
            onChange={(e) => setWork(e.target.value)}
            placeholder={t.home.contactWorkPlaceholder}
            style={{
              width: "100%",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              padding: "8px 12px",
              fontFamily: "var(--font-body)",
              fontSize: "0.875rem",
              boxSizing: "border-box",
              resize: "vertical",
            }}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{
            height: "44px",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            backgroundColor: "var(--color-riso-yellow)",
            color: "var(--color-toner)",
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "0.9375rem",
            cursor: submitting ? "not-allowed" : "pointer",
            marginTop: "4px",
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? (locale === "gu" ? "મોકલાઈ રહ્યું છે..." : "Sending...") : t.home.contactSubmit}
        </button>
      </form>

      <RequestPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        token={submittedToken}
        isEstimate={false}
        locale={locale}
      />
    </>
  );
}
