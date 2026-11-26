"use client";

/**
 * components/owner/ServicesListClient.js
 *
 * Interactive Services Manager at /owner/services:
 * - List all services grouped by category.
 * - Up and down buttons for reordering sort_order.
 * - Instant Show / Hide toggle (active boolean).
 * - Edit button -> /owner/services/[id].
 * - "+ New Service" button -> /owner/services/new.
 * - "+ New Group" modal.
 */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ServicesListClient({
  initialServices = [],
  categories = [],
  locale = "gu",
  t,
}) {
  const router = useRouter();
  const labels = t.ownerServices || {};

  const [services, setServices] = useState(initialServices);
  const [selectedCat, setSelectedCat] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [reordering, setReordering] = useState(false);

  // New Category Modal
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatNameGu, setNewCatNameGu] = useState("");
  const [newCatNameEn, setNewCatNameEn] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [catList, setCatList] = useState(categories);

  // Filtered services
  const displayedServices =
    selectedCat === "all"
      ? services
      : services.filter((s) => s.category?.id === selectedCat || s.category_id === selectedCat);

  // Toggle active status
  async function handleToggleActive(service) {
    setUpdatingId(service.id);
    const newActive = !service.active;

    try {
      const res = await fetch(`/api/owner/services/${service.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...service,
          active: newActive,
        }),
      });

      if (res.ok) {
        setServices((prev) =>
          prev.map((s) => (s.id === service.id ? { ...s, active: newActive } : s))
        );
      } else {
        alert("Failed to update status");
      }
    } catch {
      alert("Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  }

  // Reorder services
  async function handleMove(serviceId, direction) {
    const list = [...displayedServices];
    const idx = list.findIndex((s) => s.id === serviceId);
    if (idx === -1) return;

    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const currentItem = list[idx];
    const targetItem = list[targetIdx];

    // Swap sort_orders
    const updatedServices = services.map((s) => {
      if (s.id === currentItem.id) return { ...s, sort_order: targetItem.sort_order ?? (targetIdx + 1) };
      if (s.id === targetItem.id) return { ...s, sort_order: currentItem.sort_order ?? (idx + 1) };
      return s;
    });

    // Sort by sort_order
    updatedServices.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    setServices(updatedServices);

    setReordering(true);
    try {
      await fetch("/api/owner/services/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            { id: currentItem.id, sort_order: targetItem.sort_order ?? (targetIdx + 1) },
            { id: targetItem.id, sort_order: currentItem.sort_order ?? (idx + 1) },
          ],
        }),
      });
    } catch {
      // Ignore background reorder errors
    } finally {
      setReordering(false);
    }
  }

  // Delete service
  async function handleDelete(serviceId) {
    if (!confirm(labels.deleteConfirm || "Are you sure you want to delete this service?")) {
      return;
    }

    try {
      const res = await fetch(`/api/owner/services/${serviceId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        if (data.deactivated) {
          alert(data.message);
          setServices((prev) =>
            prev.map((s) => (s.id === serviceId ? { ...s, active: false } : s))
          );
        } else {
          setServices((prev) => prev.filter((s) => s.id !== serviceId));
        }
      } else {
        alert(data.error || "Failed to delete service");
      }
    } catch {
      alert("Failed to delete service");
    }
  }

  // Create category modal handler
  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCatNameGu.trim() || !newCatSlug.trim()) return;

    try {
      const res = await fetch("/api/owner/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name_gu: newCatNameGu.trim(),
          name_en: newCatNameEn.trim() || null,
          slug: newCatSlug.trim().toLowerCase(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.category) {
        setCatList((prev) => [...prev, data.category]);
        setShowCatModal(false);
        setNewCatNameGu("");
        setNewCatNameEn("");
        setNewCatSlug("");
        router.refresh();
      } else {
        alert(data.error || "Failed to create group");
      }
    } catch {
      alert("Failed to create group");
    }
  }

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
      {/* ── Top Bar / Actions ── */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <div>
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

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setShowCatModal(true)}
            style={{
              height: "44px",
              padding: "0 14px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor: "var(--color-sheet)",
              fontWeight: 700,
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
          >
            {labels.newCategory}
          </button>

          <Link
            href="/owner/services/new"
            className="hard-shadow"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "44px",
              padding: "0 18px",
              backgroundColor: "var(--color-riso-blue)",
              color: "#fff",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              fontWeight: 700,
              fontSize: "0.875rem",
              textDecoration: "none",
            }}
          >
            {labels.newService}
          </Link>
        </div>
      </div>

      {/* ── Group / Category Filter Chips ── */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setSelectedCat("all")}
          style={{
            padding: "6px 14px",
            borderRadius: "var(--radius-pill)",
            border: "2px solid var(--color-toner)",
            backgroundColor: selectedCat === "all" ? "var(--color-toner)" : "var(--color-sheet)",
            color: selectedCat === "all" ? "#fff" : "var(--color-toner)",
            fontWeight: 700,
            fontSize: "0.8125rem",
            cursor: "pointer",
          }}
        >
          {labels.allCategories} ({services.length})
        </button>

        {catList.map((cat) => {
          const count = services.filter((s) => s.category?.id === cat.id || s.category_id === cat.id).length;
          const isSelected = selectedCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              style={{
                padding: "6px 14px",
                borderRadius: "var(--radius-pill)",
                border: "2px solid var(--color-toner)",
                backgroundColor: isSelected ? "var(--color-toner)" : "var(--color-sheet)",
                color: isSelected ? "#fff" : "var(--color-toner)",
                fontWeight: 700,
                fontSize: "0.8125rem",
                cursor: "pointer",
              }}
            >
              {locale === "gu" ? cat.name_gu : (cat.name_en || cat.name_gu)} ({count})
            </button>
          );
        })}
      </div>

      {/* ── Services Table Sheet ── */}
      <div className="sheet" style={{ backgroundColor: "var(--color-sheet)", overflow: "hidden" }}>
        {displayedServices.length === 0 ? (
          <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--color-muted)" }}>
            {labels.noServices}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--color-toner)", backgroundColor: "var(--color-desk)" }}>
                  <th style={{ padding: "10px 14px", fontSize: "0.75rem", fontWeight: 700, width: "60px" }}>ક્રમ</th>
                  <th style={{ padding: "10px 14px", fontSize: "0.75rem", fontWeight: 700 }}>સેવા (Service)</th>
                  <th style={{ padding: "10px 14px", fontSize: "0.75rem", fontWeight: 700 }}>ગ્રૂપ (Group)</th>
                  <th style={{ padding: "10px 14px", fontSize: "0.75rem", fontWeight: 700 }}>ભાવ પદ્ધતિ (Mode)</th>
                  <th style={{ padding: "10px 14px", fontSize: "0.75rem", fontWeight: 700, width: "100px" }}>સ્ટેટસ</th>
                  <th style={{ padding: "10px 14px", fontSize: "0.75rem", fontWeight: 700, textAlign: "right", width: "160px" }}>ક્રિયા</th>
                </tr>
              </thead>
              <tbody>
                {displayedServices.map((service, idx) => {
                  const srvName = locale === "gu" ? service.name_gu : (service.name_en || service.name_gu);
                  const catName = service.category
                    ? (locale === "gu" ? service.category.name_gu : (service.category.name_en || service.category.name_gu))
                    : "-";

                  const modeLabels = {
                    per_page_print: labels.modePerPage || "Xerox",
                    pack_plus_extra: labels.modePackPlus || "Passport Photo",
                    per_unit_by_option: labels.modePerUnit || "Cards / Invitations",
                    no_price: labels.modeNoPrice || "Request Form",
                  };

                  return (
                    <tr
                      key={service.id || idx}
                      style={{
                        borderBottom: "1px solid var(--color-toner)",
                        opacity: service.active ? 1 : 0.6,
                        backgroundColor: service.active ? "transparent" : "#f5f5f5",
                      }}
                    >
                      {/* Sort Order Up/Down */}
                      <td style={{ padding: "12px 14px", verticalAlign: "middle" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                          <button
                            type="button"
                            onClick={() => handleMove(service.id, -1)}
                            disabled={idx === 0 || reordering}
                            title={labels.moveUp}
                            style={{
                              width: "24px",
                              height: "24px",
                              border: "1px solid var(--color-toner)",
                              borderRadius: "2px",
                              background: "#fff",
                              fontWeight: 700,
                              fontSize: "0.75rem",
                              cursor: idx === 0 ? "not-allowed" : "pointer",
                            }}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(service.id, 1)}
                            disabled={idx === displayedServices.length - 1 || reordering}
                            title={labels.moveDown}
                            style={{
                              width: "24px",
                              height: "24px",
                              border: "1px solid var(--color-toner)",
                              borderRadius: "2px",
                              background: "#fff",
                              fontWeight: 700,
                              fontSize: "0.75rem",
                              cursor: idx === displayedServices.length - 1 ? "not-allowed" : "pointer",
                            }}
                          >
                            ↓
                          </button>
                        </div>
                      </td>

                      {/* Name & Slug */}
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>
                          {srvName}
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--color-muted)" }}>
                          /{service.slug}
                        </div>
                      </td>

                      {/* Group */}
                      <td style={{ padding: "12px 14px", fontSize: "0.875rem" }}>
                        {catName}
                      </td>

                      {/* Pricing Mode */}
                      <td style={{ padding: "12px 14px", fontSize: "0.8125rem", color: "var(--color-muted)" }}>
                        {modeLabels[service.pricing_mode] || service.pricing_mode}
                      </td>

                      {/* Active Toggle Switch */}
                      <td style={{ padding: "12px 14px" }}>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(service)}
                          disabled={updatingId === service.id}
                          style={{
                            padding: "4px 8px",
                            borderRadius: "var(--radius-pill)",
                            border: "1px solid var(--color-toner)",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            backgroundColor: service.active
                              ? "var(--color-riso-green)"
                              : "var(--color-desk)",
                            color: "#000",
                          }}
                        >
                          {service.active ? labels.active : labels.inactive}
                        </button>
                      </td>

                      {/* Edit / Delete */}
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "6px" }}>
                          <Link
                            href={`/owner/services/${service.id}`}
                            style={{
                              padding: "4px 10px",
                              border: "1px solid var(--color-toner)",
                              borderRadius: "var(--radius-btn)",
                              backgroundColor: "#fff",
                              color: "var(--color-toner)",
                              fontSize: "0.8125rem",
                              fontWeight: 700,
                              textDecoration: "none",
                            }}
                          >
                            {labels.editService}
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(service.id)}
                            style={{
                              padding: "4px 8px",
                              border: "1px solid var(--color-toner)",
                              borderRadius: "var(--radius-btn)",
                              backgroundColor: "var(--color-sheet)",
                              color: "var(--color-error)",
                              fontSize: "0.8125rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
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
