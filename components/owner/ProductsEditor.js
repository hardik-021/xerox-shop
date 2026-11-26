"use client";

/**
 * components/owner/ProductsEditor.js
 *
 * Products Catalog Manager for /owner/settings.
 * Fulfills Phase 9A: "Products editable in settings, in Gujarati and English."
 *
 * Manages default products, custom products, units, rates, and default quantities.
 */
import { useState } from "react";
import { DEFAULT_PRODUCTS, UNITS } from "../../lib/billing.js";

export default function ProductsEditor({
  initialProducts = DEFAULT_PRODUCTS,
  locale = "gu",
  t,
}) {
  const labels = t.billing || {};

  const [products, setProducts] = useState(
    Array.isArray(initialProducts) && initialProducts.length > 0
      ? initialProducts
      : DEFAULT_PRODUCTS
  );

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  function handleAddProduct() {
    const newId = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setProducts((prev) => [
      ...prev,
      {
        id: newId,
        slug: newId,
        gu: "",
        en: "",
        unit: "pc",
        rate: 0,
        qty: 1,
        active: true,
      },
    ]);
    setSaveSuccess(false);
  }

  function handleUpdate(idx, field, value) {
    setProducts((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
    setSaveSuccess(false);
  }

  function handleRemove(idx) {
    setProducts((prev) => prev.filter((_, i) => i !== idx));
    setSaveSuccess(false);
  }

  function handleMove(idx, direction) {
    const target = idx + direction;
    if (target < 0 || target >= products.length) return;
    setProducts((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
    setSaveSuccess(false);
  }

  async function handleSave(e) {
    if (e) e.preventDefault();
    setErrorMsg("");
    setSaveSuccess(false);

    // Validate that every product has a Gujarati name
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      if (!p.gu || !p.gu.trim()) {
        setErrorMsg(`Product #${i + 1} requires a Gujarati name.`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/owner/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(products),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to save products");
      }

      setSaveSuccess(true);
    } catch (err) {
      setErrorMsg(err.message || "Something went wrong saving products.");
    } finally {
      setSaving(false);
    }
  }

  function getUnitLabel(unitKey) {
    return labels[`unit_${unitKey}`] || unitKey;
  }

  return (
    <div
      className="sheet"
      style={{
        backgroundColor: "var(--color-sheet)",
        padding: "20px",
        outline: "2px solid var(--color-toner)",
        borderRadius: 0,
        marginTop: "24px",
      }}
    >
      {/* Sheet Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          borderBottom: "2px solid var(--color-toner)",
          paddingBottom: "10px",
          marginBottom: "12px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700 }}>
            {labels.productsCatalog}
          </h2>
          <p
            style={{
              margin: "2px 0 0",
              fontSize: "0.75rem",
              color: "var(--color-muted)",
            }}
          >
            {labels.productsSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddProduct}
          style={{
            height: "36px",
            padding: "0 12px",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            backgroundColor: "var(--color-sheet)",
            fontWeight: 700,
            fontSize: "0.8125rem",
            cursor: "pointer",
          }}
        >
          {labels.addProduct}
        </button>
      </div>

      {saveSuccess && (
        <div
          style={{
            backgroundColor: "var(--color-riso-yellow)",
            border: "2px solid var(--color-toner)",
            padding: "8px 12px",
            marginBottom: "12px",
            fontWeight: 700,
            fontSize: "0.875rem",
          }}
        >
          ✓ {labels.productsSaved}
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            backgroundColor: "var(--color-riso-pink)",
            border: "2px solid var(--color-toner)",
            padding: "8px 12px",
            marginBottom: "12px",
            fontWeight: 700,
            fontSize: "0.875rem",
          }}
        >
          ⚠ {errorMsg}
        </div>
      )}

      {/* Products list form */}
      <form onSubmit={handleSave}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            marginBottom: "16px",
          }}
        >
          {products.map((p, idx) => (
            <div
              key={p.id || idx}
              style={{
                border: "2px solid var(--color-toner)",
                backgroundColor: "var(--color-desk)",
                padding: "10px",
                display: "grid",
                gap: "8px",
              }}
            >
              {/* Row 1: Names and Reorder/Delete */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: "0.875rem",
                    width: "24px",
                    textAlign: "center",
                  }}
                >
                  {idx + 1}
                </span>

                <input
                  type="text"
                  required
                  placeholder={labels.productGu}
                  value={p.gu || ""}
                  onChange={(e) => handleUpdate(idx, "gu", e.target.value)}
                  style={{
                    flex: "1 1 180px",
                    height: "36px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "4px",
                    padding: "0 8px",
                    boxSizing: "border-box",
                    fontWeight: 700,
                    backgroundColor: "#fff",
                  }}
                />

                <input
                  type="text"
                  placeholder={labels.productEn}
                  value={p.en || ""}
                  onChange={(e) => handleUpdate(idx, "en", e.target.value)}
                  style={{
                    flex: "1 1 180px",
                    height: "36px",
                    border: "2px solid var(--color-toner)",
                    borderRadius: "4px",
                    padding: "0 8px",
                    boxSizing: "border-box",
                    backgroundColor: "#fff",
                  }}
                />

                <div style={{ display: "flex", gap: "4px" }}>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    style={{
                      width: "32px",
                      height: "32px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "4px",
                      background: "#fff",
                      cursor: idx === 0 ? "not-allowed" : "pointer",
                      fontWeight: 700,
                    }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === products.length - 1}
                    style={{
                      width: "32px",
                      height: "32px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "4px",
                      background: "#fff",
                      cursor: idx === products.length - 1 ? "not-allowed" : "pointer",
                      fontWeight: 700,
                    }}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    title={labels.deleteProduct}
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
              </div>

              {/* Row 2: Unit, Rate, Default Qty */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.5fr 1fr 1fr",
                  gap: "10px",
                  paddingLeft: "32px",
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
                    {labels.defaultUnit}
                  </label>
                  <select
                    value={p.unit || "pc"}
                    onChange={(e) => handleUpdate(idx, "unit", e.target.value)}
                    style={{
                      width: "100%",
                      height: "34px",
                      border: "2px solid var(--color-toner)",
                      borderRadius: "4px",
                      padding: "0 6px",
                      boxSizing: "border-box",
                      backgroundColor: "#fff",
                      fontWeight: 600,
                      fontSize: "0.75rem",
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
                    {labels.defaultRate}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={p.rate}
                    onChange={(e) =>
                      handleUpdate(idx, "rate", Number(e.target.value) || 0)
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
                    {labels.defaultQty}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={p.qty || p.default_qty || 1}
                    onChange={(e) =>
                      handleUpdate(
                        idx,
                        "qty",
                        Math.max(parseInt(e.target.value, 10) || 1, 1)
                      )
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
              </div>
            </div>
          ))}
        </div>

        {/* Save button */}
        <button
          type="submit"
          disabled={saving}
          className="hard-shadow"
          style={{
            height: "44px",
            padding: "0 24px",
            backgroundColor: "var(--color-riso-blue)",
            color: "#fff",
            border: "2px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            fontWeight: 700,
            fontSize: "0.875rem",
            cursor: saving ? "wait" : "pointer",
          }}
        >
          {saving ? labels.savingProducts : labels.saveProducts}
        </button>
      </form>
    </div>
  );
}
