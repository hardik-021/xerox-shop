"use client";

/**
 * components/owner/ServiceEditor.js
 *
 * Owner Service Builder per Design.md:
 * - Quiet and plain ledger style: white sheets, 2px black outline.
 * - Sections: Basics, Pricing, Size options, Detail fields, Payment and retention.
 * - Detail fields and options have Up/Down buttons (no drag per Design.md).
 * - Live customer preview panel beside editor on desktop and below on phones.
 * - Single "Save service" button.
 * - Unsaved changes show a yellow bar at the top. No wizard, no animation.
 */
import { useState, useId } from "react";
import { useRouter } from "next/navigation";
import PerPagePrintRenderer from "../renderers/PerPagePrintRenderer.js";
import PackPlusExtraRenderer from "../renderers/PackPlusExtraRenderer.js";
import PerUnitByOptionRenderer from "../renderers/PerUnitByOptionRenderer.js";
import NoPriceRenderer from "../renderers/NoPriceRenderer.js";
import { validateService } from "../../lib/service-schema.js";

export default function ServiceEditor({
  initialService = null,
  categories = [],
  locale = "gu",
  t,
}) {
  const router = useRouter();
  const isEditing = Boolean(initialService?.id);
  const labels = t.ownerServices || {};

  // Form State
  const [categoryId, setCategoryId] = useState(
    initialService?.category_id || categories[0]?.id || ""
  );
  const [slug, setSlug] = useState(initialService?.slug || "");
  const [nameGu, setNameGu] = useState(initialService?.name_gu || "");
  const [nameEn, setNameEn] = useState(initialService?.name_en || "");
  const [descGu, setDescGu] = useState(initialService?.description_gu || "");
  const [descEn, setDescEn] = useState(initialService?.description_en || "");
  const [successMsgGu, setSuccessMsgGu] = useState(initialService?.success_message_gu || "");
  const [successMsgEn, setSuccessMsgEn] = useState(initialService?.success_message_en || "");

  // Pricing Mode
  const [pricingMode, setPricingMode] = useState(
    initialService?.pricing_mode || "no_price"
  );

  // Pricing Config
  const [perPageConfig, setPerPageConfig] = useState(
    initialService?.pricing_mode === "per_page_print" && initialService?.pricing_config
      ? initialService.pricing_config
      : {
          color_single: 10,
          color_double: 15,
          bw_single: 2,
          bw_double: 3,
          sizes: [
            { name: "A4", multiplier: 1 },
            { name: "A3", multiplier: 1 },
          ],
        }
  );

  const [packConfig, setPackConfig] = useState(
    initialService?.pricing_mode === "pack_plus_extra" && initialService?.pricing_config
      ? initialService.pricing_config
      : {
          base_qty: 8,
          base_price: 50,
          step_qty: 4,
          step_price: 30,
          max_qty: 40,
        }
  );

  const [perUnitConfig, setPerUnitConfig] = useState(
    initialService?.pricing_mode === "per_unit_by_option" && initialService?.pricing_config
      ? initialService.pricing_config
      : { min_qty: 1, max_qty: 10000 }
  );

  // Size Options (for per_unit_by_option)
  const [options, setOptions] = useState(
    initialService?.options?.length > 0
      ? initialService.options
      : [
          {
            name_gu: "બુક પોસ્ટ સાઈઝ",
            name_en: "Book post size",
            unit_price: 4,
            price_is_from: false,
            image_path: "",
          },
        ]
  );

  // Custom Detail Fields (up to 12)
  const [fields, setFields] = useState(
    initialService?.fields?.length > 0 ? initialService.fields : []
  );

  // Payment & Files
  const [paymentMode, setPaymentMode] = useState(
    initialService?.payment_mode || "none"
  );
  const [fileKeepHours, setFileKeepHours] = useState(
    initialService?.file_keep_hours ?? 24
  );
  const [active, setActive] = useState(
    initialService?.active !== undefined ? initialService.active : true
  );

  // UI state
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploadingIndex, setUploadingIndex] = useState(null);

  // Category creation modal
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatNameGu, setNewCatNameGu] = useState("");
  const [newCatNameEn, setNewCatNameEn] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [catList, setCatList] = useState(categories);

  function markDirty() {
    if (!isDirty) setIsDirty(true);
    setSaveSuccess(false);
  }

  // Derive current pricing_config object
  function getCurrentPricingConfig() {
    switch (pricingMode) {
      case "per_page_print":
        return perPageConfig;
      case "pack_plus_extra":
        return packConfig;
      case "per_unit_by_option":
        return perUnitConfig;
      case "no_price":
      default:
        return {};
    }
  }

  // Live preview service object
  const previewService = {
    id: initialService?.id || "preview-id",
    slug: slug || "preview-service",
    name_gu: nameGu || (locale === "gu" ? "સેવાનું નામ" : "Service Name"),
    name_en: nameEn || "Service Name",
    description_gu: descGu || "",
    description_en: descEn || "",
    pricing_mode: pricingMode,
    pricing_config: getCurrentPricingConfig(),
    payment_mode: paymentMode,
    file_keep_hours: Number(fileKeepHours) || 24,
    options: options.map((opt, i) => ({ ...opt, id: opt.id || `opt-${i}` })),
    fields: fields.map((f, i) => ({ ...f, id: f.id || `f-${i}` })),
    category: catList.find((c) => c.id === categoryId) || { slug: "general" },
  };

  // Option actions
  function addOption() {
    markDirty();
    setOptions((prev) => [
      ...prev,
      {
        name_gu: "",
        name_en: "",
        unit_price: 10,
        price_is_from: false,
        image_path: "",
      },
    ]);
  }

  function removeOption(idx) {
    markDirty();
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  }

  function moveOption(idx, direction) {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= options.length) return;
    markDirty();
    setOptions((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  }

  function updateOption(idx, field, val) {
    markDirty();
    setOptions((prev) =>
      prev.map((opt, i) => (i === idx ? { ...opt, [field]: val } : opt))
    );
  }

  async function handleOptionPhotoUpload(idx, file) {
    if (!file) return;
    setUploadingIndex(idx);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/owner/catalog-image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.path) {
        updateOption(idx, "image_path", data.path);
      } else {
        alert(data.error || "Failed to upload photo");
      }
    } catch {
      alert("Failed to upload photo");
    } finally {
      setUploadingIndex(null);
    }
  }

  // Field actions
  function addField() {
    if (fields.length >= 12) {
      alert(locale === "gu" ? "મહત્તમ ૧૨ ફિલ્ડ ઉમેરી શકાય." : "Maximum 12 fields allowed.");
      return;
    }
    markDirty();
    const newIdx = fields.length + 1;
    setFields((prev) => [
      ...prev,
      {
        key: `field_${newIdx}`,
        label_gu: "",
        label_en: "",
        type: "text",
        required: false,
        choices: [],
        file_accept: "image_pdf",
        file_max: 1,
      },
    ]);
  }

  function removeField(idx) {
    markDirty();
    setFields((prev) => prev.filter((_, i) => i !== idx));
  }

  function moveField(idx, direction) {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= fields.length) return;
    markDirty();
    setFields((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  }

  function updateField(idx, key, val) {
    markDirty();
    setFields((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, [key]: val } : f))
    );
  }

  // Create Category Action
  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCatNameGu.trim() || !newCatSlug.trim()) return;

    try {
      const res = await fetch("/api/owner/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name_gu: newCatNameGu.trim(),
          name_en: newCatNameEn.trim(),
          slug: newCatSlug.trim().toLowerCase(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.category) {
        setCatList((prev) => [...prev, data.category]);
        setCategoryId(data.category.id);
        setShowCatModal(false);
        setNewCatNameGu("");
        setNewCatNameEn("");
        setNewCatSlug("");
        markDirty();
      } else {
        alert(data.error || "Failed to create group");
      }
    } catch {
      alert("Failed to create group");
    }
  }

  // Save Service
  async function handleSave() {
    setErrorMsg("");
    setSaveSuccess(false);

    const payload = {
      name_gu: nameGu.trim(),
      name_en: nameEn.trim() || null,
      slug: slug.trim().toLowerCase(),
      category_id: categoryId || null,
      description_gu: descGu.trim() || null,
      description_en: descEn.trim() || null,
      pricing_mode: pricingMode,
      pricing_config: getCurrentPricingConfig(),
      payment_mode: paymentMode,
      file_keep_hours: Number(fileKeepHours) || 24,
      success_message_gu: successMsgGu.trim() || null,
      success_message_en: successMsgEn.trim() || null,
      active,
      options: pricingMode === "per_unit_by_option" ? options : [],
      fields,
    };

    // Client-side schema validation
    const validation = validateService(payload);
    if (!validation.ok) {
      setErrorMsg(validation.errors.join(", "));
      return;
    }

    setSaving(true);
    try {
      const url = isEditing
        ? `/api/owner/services/${initialService.id}`
        : "/api/owner/services";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save service");
        setSaving(false);
        return;
      }

      setIsDirty(false);
      setSaveSuccess(true);
      if (!isEditing && data.id) {
        router.push(`/owner/services/${data.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setErrorMsg("An unexpected error occurred while saving.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
      {/* ── Unsaved Changes Yellow Bar (per Design.md) ── */}
      {isDirty && (
        <div
          role="status"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 40,
            backgroundColor: "var(--color-riso-yellow)",
            border: "2px solid var(--color-toner)",
            padding: "10px 16px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontWeight: 700,
            fontSize: "0.875rem",
          }}
        >
          <span>{labels.unsavedChangesNotice || "You have unsaved changes."}</span>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="hard-shadow"
            style={{
              height: "36px",
              padding: "0 16px",
              backgroundColor: "var(--color-riso-blue)",
              color: "#fff",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              fontWeight: 700,
              fontSize: "0.8125rem",
              cursor: saving ? "wait" : "pointer",
            }}
          >
            {saving ? labels.saving : labels.saveService}
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <button
            type="button"
            onClick={() => router.push("/owner/services")}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              fontSize: "0.875rem",
              fontWeight: 700,
              textDecoration: "underline",
              cursor: "pointer",
              color: "var(--color-toner)",
              marginBottom: "4px",
            }}
          >
            ← {labels.title || "Services"}
          </button>
          <h1
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 700,
              fontSize: "1.5rem",
              margin: 0,
              color: "var(--color-toner)",
            }}
          >
            {isEditing ? labels.editorEditTitle : labels.editorNewTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="hard-shadow"
          style={{
            height: "48px",
            padding: "0 24px",
            backgroundColor: "var(--color-riso-blue)",
            color: "#fff",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            fontWeight: 700,
            fontSize: "0.9375rem",
            cursor: saving ? "wait" : "pointer",
          }}
        >
          {saving ? labels.saving : labels.saveService}
        </button>
      </div>

      {/* Feedback Messages */}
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
          ✓ {labels.saved || "Service saved successfully"}
        </div>
      )}

      {/* Responsive Two-Column Layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "24px",
          alignItems: "start",
        }}
      >
        {/* ── LEFT: Service Builder Form Sheet ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Section 1: Basics */}
          <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "20px" }}>
            <h2 style={{ margin: "0 0 16px", fontSize: "1.125rem", fontWeight: 700, borderBottom: "2px solid var(--color-toner)", paddingBottom: "8px" }}>
              {labels.basicsSection}
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.categorySelect} *
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      markDirty();
                    }}
                    style={{
                      flex: 1,
                      height: "44px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      padding: "0 10px",
                      backgroundColor: "var(--color-sheet)",
                      fontFamily: "var(--font-body)",
                    }}
                  >
                    <option value="">{labels.selectCategoryPlaceholder}</option>
                    {catList.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {locale === "gu" ? cat.name_gu : (cat.name_en || cat.name_gu)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowCatModal(true)}
                    style={{
                      height: "44px",
                      padding: "0 12px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      background: "var(--color-sheet)",
                      fontWeight: 700,
                      fontSize: "0.8125rem",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    + {labels.newCategory}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.slug} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={labels.slugPlaceholder}
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                    markDirty();
                  }}
                  style={{
                    width: "100%",
                    height: "44px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                    {labels.nameGu} *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={labels.nameGuPlaceholder}
                    value={nameGu}
                    onChange={(e) => {
                      setNameGu(e.target.value);
                      markDirty();
                    }}
                    style={{
                      width: "100%",
                      height: "44px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      padding: "0 12px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                    {labels.nameEn}
                  </label>
                  <input
                    type="text"
                    placeholder={labels.nameEnPlaceholder}
                    value={nameEn}
                    onChange={(e) => {
                      setNameEn(e.target.value);
                      markDirty();
                    }}
                    style={{
                      width: "100%",
                      height: "44px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "var(--radius-btn)",
                      padding: "0 12px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.descGu}
                </label>
                <textarea
                  rows={2}
                  placeholder={labels.descGuPlaceholder}
                  value={descGu}
                  onChange={(e) => {
                    setDescGu(e.target.value);
                    markDirty();
                  }}
                  style={{
                    width: "100%",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "8px 12px",
                    boxSizing: "border-box",
                    resize: "vertical",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.descEn}
                </label>
                <textarea
                  rows={2}
                  placeholder={labels.descEnPlaceholder}
                  value={descEn}
                  onChange={(e) => {
                    setDescEn(e.target.value);
                    markDirty();
                  }}
                  style={{
                    width: "100%",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "8px 12px",
                    boxSizing: "border-box",
                    resize: "vertical",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Pricing Mode & Numbers (Plain numbers only!) */}
          <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "20px" }}>
            <h2 style={{ margin: "0 0 16px", fontSize: "1.125rem", fontWeight: 700, borderBottom: "2px solid var(--color-toner)", paddingBottom: "8px" }}>
              {labels.pricingSection}
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "8px" }}>
                  {labels.pricingModeLabel}
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  {[
                    { id: "per_page_print", label: labels.modePerPage },
                    { id: "pack_plus_extra", label: labels.modePackPlus },
                    { id: "per_unit_by_option", label: labels.modePerUnit },
                    { id: "no_price", label: labels.modeNoPrice },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setPricingMode(mode.id);
                        markDirty();
                      }}
                      style={{
                        padding: "10px 12px",
                        textAlign: "left",
                        border: "2px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        backgroundColor:
                          pricingMode === mode.id ? "var(--color-riso-blue)" : "var(--color-sheet)",
                        color: pricingMode === mode.id ? "#fff" : "var(--color-toner)",
                        fontWeight: 700,
                        fontSize: "0.8125rem",
                        cursor: "pointer",
                      }}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode 1: Per Page Print */}
              {pricingMode === "per_page_print" && (
                <div style={{ backgroundColor: "var(--color-desk)", padding: "16px", border: "2px solid var(--color-toner)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.colorSingle}
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={perPageConfig.color_single}
                        onChange={(e) => {
                          setPerPageConfig({ ...perPageConfig, color_single: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.colorDouble}
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={perPageConfig.color_double}
                        onChange={(e) => {
                          setPerPageConfig({ ...perPageConfig, color_double: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.bwSingle}
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={perPageConfig.bw_single}
                        onChange={(e) => {
                          setPerPageConfig({ ...perPageConfig, bw_single: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.bwDouble}
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={perPageConfig.bw_double}
                        onChange={(e) => {
                          setPerPageConfig({ ...perPageConfig, bw_double: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Mode 2: Pack Plus Extra */}
              {pricingMode === "pack_plus_extra" && (
                <div style={{ backgroundColor: "var(--color-desk)", padding: "16px", border: "2px solid var(--color-toner)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.baseQty}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={packConfig.base_qty}
                        onChange={(e) => {
                          setPackConfig({ ...packConfig, base_qty: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.basePrice}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={packConfig.base_price}
                        onChange={(e) => {
                          setPackConfig({ ...packConfig, base_price: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.stepQty}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={packConfig.step_qty}
                        onChange={(e) => {
                          setPackConfig({ ...packConfig, step_qty: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.stepPrice}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={packConfig.step_price}
                        onChange={(e) => {
                          setPackConfig({ ...packConfig, step_price: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.maxQty}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={packConfig.max_qty}
                        onChange={(e) => {
                          setPackConfig({ ...packConfig, max_qty: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Mode 3: Per Unit by Option */}
              {pricingMode === "per_unit_by_option" && (
                <div style={{ backgroundColor: "var(--color-desk)", padding: "16px", border: "2px solid var(--color-toner)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.minQty}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={perUnitConfig.min_qty}
                        onChange={(e) => {
                          setPerUnitConfig({ ...perUnitConfig, min_qty: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, marginBottom: "2px" }}>
                        {labels.maxQtyOption}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={perUnitConfig.max_qty}
                        onChange={(e) => {
                          setPerUnitConfig({ ...perUnitConfig, max_qty: Number(e.target.value) });
                          markDirty();
                        }}
                        style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 8px", boxSizing: "border-box" }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Size Options Builder (if per_unit_by_option) */}
          {pricingMode === "per_unit_by_option" && (
            <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "2px solid var(--color-toner)", paddingBottom: "8px" }}>
                <h2 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700 }}>
                  {labels.optionsSection}
                </h2>
                <button
                  type="button"
                  onClick={addOption}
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
                  {labels.addOption}
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {options.map((opt, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: "2px solid var(--color-toner)",
                      padding: "12px",
                      backgroundColor: "var(--color-desk)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                        #{idx + 1} {opt.name_gu || "વિકલ્પ"}
                      </span>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button
                          type="button"
                          onClick={() => moveOption(idx, -1)}
                          disabled={idx === 0}
                          title={labels.moveUp}
                          style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "#fff", cursor: idx === 0 ? "not-allowed" : "pointer", fontWeight: 700 }}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveOption(idx, 1)}
                          disabled={idx === options.length - 1}
                          title={labels.moveDown}
                          style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "#fff", cursor: idx === options.length - 1 ? "not-allowed" : "pointer", fontWeight: 700 }}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removeOption(idx)}
                          title={labels.deleteService}
                          style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "var(--color-riso-pink)", color: "#000", cursor: "pointer", fontWeight: 700 }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                          {labels.optionNameGu} *
                        </label>
                        <input
                          type="text"
                          required
                          value={opt.name_gu}
                          onChange={(e) => updateOption(idx, "name_gu", e.target.value)}
                          style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                          {labels.optionNameEn}
                        </label>
                        <input
                          type="text"
                          value={opt.name_en || ""}
                          onChange={(e) => updateOption(idx, "name_en", e.target.value)}
                          style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px" }}>
                      <div style={{ width: "120px" }}>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                          {labels.unitPrice}
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={opt.unit_price}
                          onChange={(e) => updateOption(idx, "unit_price", Number(e.target.value))}
                          style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                        />
                      </div>

                      <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.8125rem", fontWeight: 700, cursor: "pointer", marginTop: "16px" }}>
                        <input
                          type="checkbox"
                          checked={Boolean(opt.price_is_from)}
                          onChange={(e) => updateOption(idx, "price_is_from", e.target.checked)}
                          style={{ width: "18px", height: "18px" }}
                        />
                        {labels.priceIsFrom}
                      </label>

                      {/* Photo Upload */}
                      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "8px" }}>
                        {opt.image_path ? (
                          <span style={{ fontSize: "0.75rem", color: "var(--color-riso-green)", fontWeight: 700 }}>
                            ✓ {labels.optionPhoto}
                          </span>
                        ) : null}
                        <label
                          style={{
                            height: "36px",
                            padding: "0 12px",
                            display: "inline-flex",
                            alignItems: "center",
                            border: "2px solid var(--color-toner)",
                            borderRadius: "4px",
                            backgroundColor: "#fff",
                            fontSize: "0.8125rem",
                            fontWeight: 700,
                            cursor: uploadingIndex === idx ? "wait" : "pointer",
                          }}
                        >
                          {uploadingIndex === idx ? labels.uploadingPhoto : labels.uploadPhotoBtn}
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: "none" }}
                            disabled={uploadingIndex === idx}
                            onChange={(e) => handleOptionPhotoUpload(idx, e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Detail Fields Builder (Up to 12 fields) */}
          <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "2px solid var(--color-toner)", paddingBottom: "8px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700 }}>
                  {labels.fieldsSection}
                </h2>
                <span style={{ fontSize: "0.75rem", color: "var(--color-muted)" }}>
                  ({fields.length} / 12)
                </span>
              </div>
              <button
                type="button"
                onClick={addField}
                disabled={fields.length >= 12}
                style={{
                  height: "36px",
                  padding: "0 12px",
                  border: "2px solid var(--color-toner)",
                  borderRadius: "var(--radius-btn)",
                  background: "var(--color-sheet)",
                  fontWeight: 700,
                  fontSize: "0.8125rem",
                  cursor: fields.length >= 12 ? "not-allowed" : "pointer",
                }}
              >
                {labels.addField}
              </button>
            </div>

            {fields.length === 0 ? (
              <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--color-muted)" }}>
                {labels.noFieldsYet}
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {fields.map((f, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: "2px solid var(--color-toner)",
                      padding: "12px",
                      backgroundColor: "var(--color-desk)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                        #{idx + 1} {f.label_gu || f.key}
                      </span>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button
                          type="button"
                          onClick={() => moveField(idx, -1)}
                          disabled={idx === 0}
                          title={labels.moveUp}
                          style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "#fff", cursor: idx === 0 ? "not-allowed" : "pointer", fontWeight: 700 }}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveField(idx, 1)}
                          disabled={idx === fields.length - 1}
                          title={labels.moveDown}
                          style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "#fff", cursor: idx === fields.length - 1 ? "not-allowed" : "pointer", fontWeight: 700 }}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removeField(idx)}
                          title={labels.deleteService}
                          style={{ width: "32px", height: "32px", border: "2px solid var(--color-toner)", borderRadius: "4px", background: "var(--color-riso-pink)", color: "#000", cursor: "pointer", fontWeight: 700 }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                          {labels.fieldKey} *
                        </label>
                        <input
                          type="text"
                          required
                          value={f.key}
                          onChange={(e) => updateField(idx, "key", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))}
                          style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                          {labels.fieldType}
                        </label>
                        <select
                          value={f.type}
                          onChange={(e) => updateField(idx, "type", e.target.value)}
                          style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", backgroundColor: "#fff", boxSizing: "border-box" }}
                        >
                          <option value="text">{labels.typeText}</option>
                          <option value="textarea">{labels.typeTextarea}</option>
                          <option value="number">{labels.typeNumber}</option>
                          <option value="select">{labels.typeSelect}</option>
                          <option value="file">{labels.typeFile}</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                          {labels.fieldLabelGu} *
                        </label>
                        <input
                          type="text"
                          required
                          value={f.label_gu}
                          onChange={(e) => updateField(idx, "label_gu", e.target.value)}
                          style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                          {labels.fieldLabelEn}
                        </label>
                        <input
                          type="text"
                          value={f.label_en || ""}
                          onChange={(e) => updateField(idx, "label_en", e.target.value)}
                          style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.8125rem", fontWeight: 700, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={Boolean(f.required)}
                          onChange={(e) => updateField(idx, "required", e.target.checked)}
                          style={{ width: "18px", height: "18px" }}
                        />
                        {labels.fieldRequired}
                      </label>

                      {f.type === "select" && (
                        <div style={{ flex: 1, minWidth: "200px" }}>
                          <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                            {labels.choicesLabel}
                          </label>
                          <input
                            type="text"
                            placeholder={labels.choicesPlaceholder}
                            value={(f.choices || []).join(", ")}
                            onChange={(e) =>
                              updateField(
                                idx,
                                "choices",
                                e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                              )
                            }
                            style={{ width: "100%", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", boxSizing: "border-box" }}
                          />
                        </div>
                      )}

                      {f.type === "file" && (
                        <>
                          <div>
                            <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                              {labels.fileAcceptLabel}
                            </label>
                            <select
                              value={f.file_accept || "image_pdf"}
                              onChange={(e) => updateField(idx, "file_accept", e.target.value)}
                              style={{ height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px", backgroundColor: "#fff" }}
                            >
                              <option value="image">{labels.acceptImage}</option>
                              <option value="pdf">{labels.acceptPdf}</option>
                              <option value="image_pdf">{labels.acceptImagePdf}</option>
                            </select>
                          </div>
                          <div>
                            <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700 }}>
                              {labels.fileMaxLabel}
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="5"
                              value={f.file_max || 1}
                              onChange={(e) => updateField(idx, "file_max", Number(e.target.value))}
                              style={{ width: "80px", height: "36px", border: "2px solid var(--color-toner)", borderRadius: "4px", padding: "0 8px" }}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 5: Payment & File Retention */}
          <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", padding: "20px" }}>
            <h2 style={{ margin: "0 0 16px", fontSize: "1.125rem", fontWeight: 700, borderBottom: "2px solid var(--color-toner)", paddingBottom: "8px" }}>
              {labels.paymentFilesSection}
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.paymentModeLabel}
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => {
                    setPaymentMode(e.target.value);
                    markDirty();
                  }}
                  style={{
                    width: "100%",
                    height: "44px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 12px",
                    backgroundColor: "var(--color-sheet)",
                  }}
                >
                  <option value="none">{labels.payModeNone}</option>
                  <option value="upi_or_cash">{labels.payModeUpiCash}</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.fileKeepHoursLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  value={fileKeepHours}
                  onChange={(e) => {
                    setFileKeepHours(Number(e.target.value));
                    markDirty();
                  }}
                  style={{
                    width: "120px",
                    height: "44px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    padding: "0 12px",
                  }}
                />
                <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "var(--color-muted)" }}>
                  {labels.fileKeepHoursHelper}
                </p>
              </div>

              <div style={{ borderTop: "1px solid var(--color-toner)", paddingTop: "12px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "0.875rem", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => {
                      setActive(e.target.checked);
                      markDirty();
                    }}
                    style={{ width: "20px", height: "20px" }}
                  />
                  {labels.statusActiveLabel}
                </label>
                <p style={{ margin: "4px 0 0 28px", fontSize: "0.75rem", color: "var(--color-muted)" }}>
                  {labels.activeHelper}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Live Customer Preview (per Design.md) ── */}
        <div
          style={{
            position: "sticky",
            top: "20px",
            border: "2px solid var(--color-toner)",
            backgroundColor: "var(--color-desk)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--color-toner)",
              color: "#fff",
              padding: "8px 12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            <span>{labels.livePreviewTitle}</span>
            <span style={{ color: "var(--color-riso-yellow)" }}>LIVE</span>
          </div>

          <div style={{ padding: "16px", maxHeight: "85vh", overflowY: "auto" }}>
            {pricingMode === "per_page_print" && (
              <PerPagePrintRenderer service={previewService} locale={locale} t={t} />
            )}
            {pricingMode === "pack_plus_extra" && (
              <PackPlusExtraRenderer service={previewService} locale={locale} t={t} />
            )}
            {pricingMode === "per_unit_by_option" && (
              <PerUnitByOptionRenderer service={previewService} locale={locale} t={t} />
            )}
            {pricingMode === "no_price" && (
              <NoPriceRenderer service={previewService} locale={locale} t={t} previewOnly={true} />
            )}
          </div>
        </div>
      </div>

      {/* ── Category Creation Modal ── */}
      {showCatModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: "16px",
          }}
        >
          <div
            className="sheet hard-shadow"
            style={{
              backgroundColor: "var(--color-sheet)",
              maxWidth: "480px",
              width: "100%",
              padding: "24px",
            }}
          >
            <h3 style={{ margin: "0 0 16px", fontSize: "1.125rem", fontWeight: 700 }}>
              {labels.catModalTitle}
            </h3>

            <form onSubmit={handleCreateCategory} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.catNameGu} *
                </label>
                <input
                  type="text"
                  required
                  placeholder="દા.ત. બેનર અને હોર્ડિંગ્સ"
                  value={newCatNameGu}
                  onChange={(e) => setNewCatNameGu(e.target.value)}
                  style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 10px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.catNameEn}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Banners & Hoardings"
                  value={newCatNameEn}
                  onChange={(e) => setNewCatNameEn(e.target.value)}
                  style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 10px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, marginBottom: "4px" }}>
                  {labels.catSlug} *
                </label>
                <input
                  type="text"
                  required
                  placeholder="banners"
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                  style={{ width: "100%", height: "40px", border: "2px solid var(--color-toner)", borderRadius: "var(--radius-btn)", padding: "0 10px", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                <button
                  type="button"
                  onClick={() => setShowCatModal(false)}
                  style={{
                    height: "40px",
                    padding: "0 16px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    backgroundColor: "#fff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {labels.cancelBtn}
                </button>
                <button
                  type="submit"
                  style={{
                    height: "40px",
                    padding: "0 16px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "var(--radius-btn)",
                    backgroundColor: "var(--color-riso-blue)",
                    color: "#fff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {labels.createCatBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
