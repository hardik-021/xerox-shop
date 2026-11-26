"use client";

/**
 * components/owner/SettingsEditor.js
 *
 * Shop Settings Editor for /owner/settings.
 * Manages shop details and dynamic "Other Works" rate board items.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { validateSettings } from "../../lib/service-schema.js";

export default function SettingsEditor({ initialSettings = {}, locale = "gu", t }) {
  const router = useRouter();
  const labels = t.ownerSettings || {};

  const [shopNameGu, setShopNameGu] = useState(initialSettings.shop_name_gu || "");
  const [shopNameEn, setShopNameEn] = useState(initialSettings.shop_name_en || "");
  const [taglineGu, setTaglineGu] = useState(initialSettings.tagline_gu || "");
  const [taglineEn, setTaglineEn] = useState(initialSettings.tagline_en || "");
  const [proprietorGu, setProprietorGu] = useState(initialSettings.proprietor_gu || "");
  const [proprietorEn, setProprietorEn] = useState(initialSettings.proprietor_en || "");
  const [addressGu, setAddressGu] = useState(initialSettings.address_gu || "");
  const [addressEn, setAddressEn] = useState(initialSettings.address_en || "");
  const [phone, setPhone] = useState(initialSettings.phone || "");
  const [upiId, setUpiId] = useState(initialSettings.upi_id || "");

  const [otherWorks, setOtherWorks] = useState(
    Array.isArray(initialSettings.other_works) && initialSettings.other_works.length > 0
      ? initialSettings.other_works
      : [
          { gu: "બિલ બુક", en: "Bill books and receipt pads" },
          { gu: "લેટરપેડ", en: "Letterpads" },
          { gu: "સ્ટીકર પ્રિન્ટીંગ", en: "Stickers and labels" },
          { gu: "અન્ય તમામ પ્રિન્ટીંગ કામગીરી", en: "All other printing works" },
        ]
  );

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  function addWorkItem() {
    setOtherWorks((prev) => [...prev, { gu: "", en: "" }]);
    setSaveSuccess(false);
  }

  function removeWorkItem(idx) {
    setOtherWorks((prev) => prev.filter((_, i) => i !== idx));
    setSaveSuccess(false);
  }

  function moveWorkItem(idx, direction) {
    const target = idx + direction;
    if (target < 0 || target >= otherWorks.length) return;
    setOtherWorks((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
    setSaveSuccess(false);
  }

  function updateWorkItem(idx, key, val) {
    setOtherWorks((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item))
    );
    setSaveSuccess(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    setErrorMsg("");
    setSaveSuccess(false);

    const payload = {
      shop_name_gu: shopNameGu.trim(),
      shop_name_en: shopNameEn.trim() || null,
      tagline_gu: taglineGu.trim() || null,
      tagline_en: taglineEn.trim() || null,
      proprietor_gu: proprietorGu.trim() || null,
      proprietor_en: proprietorEn.trim() || null,
      address_gu: addressGu.trim() || null,
      address_en: addressEn.trim() || null,
      phone: phone.trim() || null,
      upi_id: upiId.trim() || null,
      other_works: otherWorks.filter((w) => w.gu && w.gu.trim() !== ""),
    };

    const validation = validateSettings(payload);
    if (!validation.ok) {
      setErrorMsg(validation.errors.join(", "));
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/owner/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save settings");
        setSaving(false);
        return;
      }

      setSaveSuccess(true);
      router.refresh();
    } catch {
      setErrorMsg("An unexpected error occurred while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div style={{ marginBottom: "24px" }}>
        <h1
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 700,
            fontSize: "1.5rem",
            margin: "0 0 4px",
            color: "var(--color-toner)",
          }}
        >
          {labels.title}
        </h1>
        <p style={{ margin: 0, color: "var(--color-muted)", fontSize: "0.875rem" }}>
          {labels.subtitle}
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
            marginBottom: "16px",
            fontWeight: 700,
            fontSize: "0.875rem",
          }}
        >
          {errorMsg}
        </div>
      )}

      {saveSuccess && (
        <div
          role="status"
          style={{
            backgroundColor: "var(--color-sheet)",
            border: "2px solid var(--color-riso-green)",
            color: "var(--color-toner)",
            padding: "12px 16px",
            marginBottom: "16px",
            fontWeight: 700,
            fontSize: "0.875rem",
          }}
        >
          ✓ {labels.saved}
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Basic Shop Info Sheet */}
        <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "20px" }}>
          <h2 style={{ margin: "0 0 16px", fontSize: "1.125rem", fontWeight: 700, borderBottom: "2px solid var(--color-toner)", paddingBottom: "8px" }}>
            સામાન્ય વિગતો (Shop Info)
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.shopNameGu} *
                </label>
                <input
                  type="text"
                  required
                  value={shopNameGu}
                  onChange={(e) => setShopNameGu(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.shopNameEn}
                </label>
                <input
                  type="text"
                  value={shopNameEn}
                  onChange={(e) => setShopNameEn(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.taglineGu}
                </label>
                <input
                  type="text"
                  value={taglineGu}
                  onChange={(e) => setTaglineGu(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.taglineEn}
                </label>
                <input
                  type="text"
                  value={taglineEn}
                  onChange={(e) => setTaglineEn(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.proprietorGu}
                </label>
                <input
                  type="text"
                  value={proprietorGu}
                  onChange={(e) => setProprietorGu(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.proprietorEn}
                </label>
                <input
                  type="text"
                  value={proprietorEn}
                  onChange={(e) => setProprietorEn(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.addressGu}
                </label>
                <input
                  type="text"
                  value={addressGu}
                  onChange={(e) => setAddressGu(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.addressEn}
                </label>
                <input
                  type="text"
                  value={addressEn}
                  onChange={(e) => setAddressEn(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.phone} *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.upiId}
                </label>
                <input
                  type="text"
                  placeholder={labels.upiIdPlaceholder}
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  style={{ width: "100%", height: "44px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 12px", boxSizing: "border-box" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Other Works (Rate Board List) Sheet */}
        <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", borderBottom: "2px solid var(--color-toner)", paddingBottom: "8px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700 }}>
                {labels.otherWorksTitle}
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: "0.75rem", color: "var(--color-muted)" }}>
                {labels.otherWorksDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={addWorkItem}
              style={{
                height: "36px",
                padding: "0 12px",
                border: "2px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                background: "var(--color-sheet)",
                fontWeight: 700,
                fontSize: "0.8125rem",
                cursor: "pointer",
              }}
            >
              {labels.addWorkItem}
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
            {otherWorks.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px",
                  border: "2px solid var(--color-toner)",
                  backgroundColor: "var(--color-desk)",
                }}
              >
                <span style={{ fontWeight: 700, fontSize: "0.875rem", width: "24px", textAlign: "center" }}>
                  {idx + 1}
                </span>

                <input
                  type="text"
                  required
                  placeholder={labels.workGuPlaceholder}
                  value={item.gu}
                  onChange={(e) => updateWorkItem(idx, "gu", e.target.value)}
                  style={{ flex: 1, height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                />

                <input
                  type="text"
                  placeholder={labels.workEnPlaceholder}
                  value={item.en || ""}
                  onChange={(e) => updateWorkItem(idx, "en", e.target.value)}
                  style={{ flex: 1, height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                />

                <button
                  type="button"
                  onClick={() => moveWorkItem(idx, -1)}
                  disabled={idx === 0}
                  style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "#fff", cursor: idx === 0 ? "not-allowed" : "pointer", fontWeight: 700 }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveWorkItem(idx, 1)}
                  disabled={idx === otherWorks.length - 1}
                  style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "#fff", cursor: idx === otherWorks.length - 1 ? "not-allowed" : "pointer", fontWeight: 700 }}
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => removeWorkItem(idx)}
                  style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "var(--color-riso-pink)", cursor: "pointer", fontWeight: 700 }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div>
          <button
            type="submit"
            disabled={saving}
            className="hard-shadow"
            style={{
              height: "48px",
              padding: "0 28px",
              backgroundColor: "var(--color-riso-blue)",
              color: "#fff",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              fontWeight: 700,
              fontSize: "0.9375rem",
              cursor: saving ? "wait" : "pointer",
            }}
          >
            {saving ? labels.saving : labels.saveSettings}
          </button>
        </div>
      </form>
    </div>
  );
}
