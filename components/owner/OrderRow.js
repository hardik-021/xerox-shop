"use client";

import { useState } from "react";
import { isFileExpired } from "../../lib/owner-orders.js";

/**
 * components/owner/OrderRow.js
 *
 * Individual row card in the owner orders queue:
 * - Order token, service name, customer name, phone with direct Call & WhatsApp links.
 * - Formatted submission time.
 * - Service-specific details: Xerox print options, photo counts, card sizes, custom fields.
 * - File download links with retention check ("File expired" warning if past keep time).
 * - Payment status, UTR, screenshot proof preview, "Mark paid" button.
 * - 4-step status sequence selector (Pending, In progress, Ready, Collected).
 */
export default function OrderRow({
  order,
  isNew = false,
  onStatusChange,
  onMarkPaid,
  locale = "gu",
  t,
}) {
  const [downloadingId, setDownloadingId] = useState(null);
  const [expiredFiles, setExpiredFiles] = useState({});
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUpdatingPayment, setIsUpdatingPayment] = useState(false);

  const token = order.token || "------";
  const serviceName =
    locale === "gu"
      ? order.service_name_gu || "ઓર્ડર"
      : order.service_name_en || order.service_name_gu || "Order";
  const customerName = order.customer_name || "—";
  const phone = order.phone || order.customer_phone || "";
  const total = order.total_price;
  const isEstimate = order.price_is_estimate;
  const status = order.status || "submitted";
  const paymentStatus = order.payment_status || "pending";
  const paymentMethod = order.payment_method || "cash";

  const timeFormatted = order.created_at
    ? new Date(order.created_at).toLocaleTimeString(
        locale === "gu" ? "gu-IN" : "en-IN",
        { hour: "2-digit", minute: "2-digit" }
      )
    : "";

  const steps = [
    { key: "submitted", num: 1, label: t.owner.stepSubmitted },
    { key: "in_progress", num: 2, label: t.owner.stepInProgress },
    { key: "ready", num: 3, label: t.owner.stepReady },
    { key: "collected", num: 4, label: t.owner.stepCollected },
  ];

  const statusLevelMap = {
    submitted: 1,
    pending: 1,
    in_progress: 2,
    ready: 3,
    collected: 4,
    done: 4,
  };
  const currentLevel = statusLevelMap[status] || 1;

  async function handleDownload(file) {
    if (isFileExpired(file) || expiredFiles[file.id]) {
      setExpiredFiles((prev) => ({ ...prev, [file.id]: true }));
      return;
    }

    setDownloadingId(file.id);
    try {
      const res = await fetch(
        `/api/owner/orders/${order.id}/file?file_id=${file.id}`
      );
      const data = await res.json();
      if (!res.ok || data.expired) {
        setExpiredFiles((prev) => ({ ...prev, [file.id]: true }));
      } else if (data.download_url) {
        window.open(data.download_url, "_blank");
      }
    } catch {
      // Ignore network download errors
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleStepClick(nextStepKey) {
    if (isUpdatingStatus || nextStepKey === status) return;
    setIsUpdatingStatus(true);
    await onStatusChange(order.id, nextStepKey);
    setIsUpdatingStatus(false);
  }

  async function handleMarkPaidClick() {
    if (isUpdatingPayment || paymentStatus === "paid") return;
    setIsUpdatingPayment(true);
    await onMarkPaid(order.id);
    setIsUpdatingPayment(false);
  }

  // Stamp styling
  const isPaid = paymentStatus === "paid";
  const stampText = isPaid
    ? t.owner.markedPaid
    : paymentMethod === "cash"
    ? "Cash"
    : "Unpaid";
  const stampClass = isPaid
    ? "stamp--paid"
    : paymentMethod === "cash"
    ? "stamp--cash"
    : "stamp--unpaid";

  return (
    <div
      className={`sheet ${isNew ? "animate-yellow-fade" : ""}`}
      style={{
        position: "relative",
        backgroundColor: "var(--color-sheet)",
        outline: "2px solid var(--color-toner)",
        padding: "16px",
        marginBottom: "16px",
      }}
    >
      {/* Top row: Token + Time + Payment Stamp */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          borderBottom: "1px solid var(--color-toner)",
          paddingBottom: "10px",
          marginBottom: "12px",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.5rem",
              fontWeight: 700,
              color: "var(--color-toner)",
              lineHeight: 1,
            }}
          >
            {token}
          </span>
          <span
            style={{
              fontSize: "0.75rem",
              color: "var(--color-muted)",
              fontWeight: 500,
            }}
          >
            {timeFormatted}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {total !== null && total !== undefined && (
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: "1.125rem",
                color: "var(--color-toner)",
              }}
            >
              {isEstimate ? `from ₹${total}` : `₹${total}`}
            </span>
          )}

          <span
            className={`stamp ${stampClass}`}
            style={{ fontSize: "0.75rem", padding: "2px 8px" }}
          >
            {stampText}
          </span>

          {!isPaid && paymentStatus !== "not_required" && (
            <button
              type="button"
              onClick={handleMarkPaidClick}
              disabled={isUpdatingPayment}
              className="tactile"
              style={{
                height: "28px",
                border: "1.5px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                backgroundColor: "var(--color-riso-green)",
                color: "var(--color-toner)",
                fontSize: "0.75rem",
                fontWeight: 700,
                padding: "0 10px",
                cursor: "pointer",
              }}
            >
              {isUpdatingPayment ? "..." : t.owner.markPaid}
            </button>
          )}
        </div>
      </div>

      {/* Customer & Service Info */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: "8px",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <div>
          <span
            style={{
              fontWeight: 700,
              fontSize: "1rem",
              color: "var(--color-toner)",
              marginRight: "8px",
            }}
          >
            {customerName}
          </span>
          <span
            style={{
              fontSize: "0.875rem",
              color: "var(--color-muted)",
            }}
          >
            {serviceName}
          </span>
        </div>

        {/* Customer Call & WhatsApp Action Buttons */}
        {phone && (
          <div style={{ display: "flex", gap: "6px" }}>
            <a
              href={`tel:${phone}`}
              className="tactile"
              style={{
                display: "inline-flex",
                alignItems: "center",
                height: "26px",
                padding: "0 8px",
                border: "1px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                backgroundColor: "var(--color-riso-blue)",
                color: "#FFFFFF",
                fontSize: "0.75rem",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              📞 {t.owner.customerCall}
            </a>

            <a
              href={`https://wa.me/91${phone.replace(
                /\D/g,
                ""
              )}?text=${encodeURIComponent(
                locale === "gu"
                  ? `નમસ્તે ${customerName}, ચામુંડા કોમ્પ્યુટર તરફથી તમારા ઓર્ડર ${token} સંદર્ભે.`
                  : `Hello ${customerName}, from Chamunda Computer regarding order ${token}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile"
              style={{
                display: "inline-flex",
                alignItems: "center",
                height: "26px",
                padding: "0 8px",
                border: "1px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                backgroundColor: "var(--color-riso-green)",
                color: "var(--color-toner)",
                fontSize: "0.75rem",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              💬 WhatsApp
            </a>
          </div>
        )}
      </div>

      {/* Xerox / Print specific options */}
      {order.print_options && (
        <div
          style={{
            backgroundColor: "var(--color-desk)",
            padding: "8px 12px",
            fontSize: "0.8125rem",
            marginBottom: "10px",
            border: "1px solid var(--color-toner)",
          }}
        >
          <strong>
            {order.print_options.page_count || 1} {locale === "gu" ? "પેજ" : "pages"}
          </strong>{" "}
          • {order.print_options.paper_size || "A4"} •{" "}
          {order.print_options.color_mode === "color"
            ? locale === "gu"
              ? "કલર"
              : "Color"
            : locale === "gu"
            ? "બ્લેક/વ્હાઇટ"
            : "B&W"}{" "}
          •{" "}
          {order.print_options.sides === "double"
            ? locale === "gu"
              ? "બંને બાજુ"
              : "Double side"
            : locale === "gu"
            ? "એક બાજુ"
            : "Single side"}{" "}
          •{" "}
          <strong>
            {order.print_options.copies || 1} {locale === "gu" ? "નકલ" : "copies"}
          </strong>
        </div>
      )}

      {/* Card Option / Quantity details */}
      {(order.option_name_gu || order.option_name_en) && (
        <div
          style={{
            backgroundColor: "var(--color-desk)",
            padding: "8px 12px",
            fontSize: "0.8125rem",
            marginBottom: "10px",
            border: "1px solid var(--color-toner)",
          }}
        >
          <strong>
            {locale === "gu"
              ? order.option_name_gu
              : order.option_name_en || order.option_name_gu}
          </strong>{" "}
          • {order.quantity || 1} {locale === "gu" ? "કાર્ડ" : "cards"}
        </div>
      )}

      {/* Custom field answers or customer notes */}
      {order.answers && Object.keys(order.answers).length > 0 && (
        <div
          style={{
            backgroundColor: "var(--color-desk)",
            padding: "8px 12px",
            fontSize: "0.8125rem",
            marginBottom: "10px",
            border: "1px solid var(--color-toner)",
          }}
        >
          {Object.entries(order.answers).map(([key, val]) => (
            <div key={key} style={{ margin: "2px 0" }}>
              <span style={{ color: "var(--color-muted)", fontWeight: 600 }}>
                {key}:{" "}
              </span>
              <span>{typeof val === "object" ? JSON.stringify(val) : String(val)}</span>
            </div>
          ))}
        </div>
      )}

      {/* UTR info if present */}
      {order.utr && (
        <div
          style={{
            fontSize: "0.8125rem",
            marginBottom: "8px",
            padding: "4px 8px",
            background: "var(--color-riso-yellow)",
            display: "inline-block",
            border: "1px solid var(--color-toner)",
          }}
        >
          <strong>{t.owner.utrLabel}:</strong> {order.utr}
        </div>
      )}

      {/* Attached Files List & Downloads */}
      {Array.isArray(order.files) && order.files.length > 0 && (
        <div
          style={{
            borderTop: "1px dashed var(--color-toner)",
            paddingTop: "8px",
            marginBottom: "12px",
          }}
        >
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              color: "var(--color-muted)",
              display: "block",
              marginBottom: "4px",
            }}
          >
            {locale === "gu" ? "અપલોડ કરેલ ફાઇલો" : "Uploaded Files"}
          </span>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {order.files.map((file) => {
              const expired = isFileExpired(file) || expiredFiles[file.id];
              return (
                <div
                  key={file.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    backgroundColor: "var(--color-desk)",
                    padding: "6px 10px",
                    border: "1px solid var(--color-toner)",
                    fontSize: "0.8125rem",
                  }}
                >
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      maxWidth: "200px",
                    }}
                  >
                    📄 {file.file_name} (
                    {(file.file_size / (1024 * 1024)).toFixed(1)} MB)
                  </span>

                  {expired ? (
                    <span
                      style={{
                        color: "var(--color-error)",
                        fontWeight: 700,
                        fontSize: "0.75rem",
                      }}
                    >
                      {t.owner.fileExpired}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDownload(file)}
                      disabled={downloadingId === file.id}
                      className="tactile"
                      style={{
                        padding: "2px 8px",
                        border: "1px solid var(--color-toner)",
                        borderRadius: "var(--radius-btn)",
                        backgroundColor: "var(--color-sheet)",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {downloadingId === file.id
                        ? "..."
                        : `⬇ ${t.owner.download}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create bill from this order (Phase 9B) */}
      <div
        style={{
          borderTop: "1px dashed var(--color-toner)",
          paddingTop: "8px",
          marginBottom: "8px",
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        <a
          href={`/owner/billing?name=${encodeURIComponent(
            customerName !== "—" ? customerName : ""
          )}&phone=${encodeURIComponent(phone)}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "4px 10px",
            fontSize: "0.75rem",
            fontWeight: 700,
            border: "1.5px solid var(--color-toner)",
            borderRadius: "var(--radius-btn)",
            backgroundColor: "var(--color-sheet)",
            color: "var(--color-toner)",
            textDecoration: "none",
          }}
        >
          🧾 {t.billing?.createBillFromOrder || (locale === "gu" ? "આ ઓર્ડર પરથી બિલ બનાવો" : "Create bill from this order")}
        </a>
      </div>

      {/* 4-Step Status Sequence Selector */}
      <div
        style={{
          borderTop: "1px solid var(--color-toner)",
          paddingTop: "10px",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "6px",
        }}
      >
        {steps.map((st) => {
          const isSelected = st.num <= currentLevel;
          const isCurrent = st.num === currentLevel;

          let btnBg = "var(--color-sheet)";
          if (st.key === "ready" && isSelected) btnBg = "var(--color-riso-green)";
          else if (st.key === "in_progress" && isSelected) btnBg = "var(--color-riso-blue)";
          else if (st.key === "collected" && isSelected) btnBg = "var(--color-toner)";
          else if (isSelected) btnBg = "var(--color-riso-yellow)";

          const btnTextColor =
            (st.key === "in_progress" || st.key === "collected") && isSelected
              ? "#FFFFFF"
              : "var(--color-toner)";

          return (
            <button
              key={st.key}
              type="button"
              onClick={() => handleStepClick(st.key)}
              className="tactile"
              style={{
                height: "36px",
                border: isCurrent
                  ? "2.5px solid var(--color-toner)"
                  : "1px solid var(--color-toner)",
                borderRadius: "var(--radius-btn)",
                backgroundColor: btnBg,
                color: btnTextColor,
                fontFamily: "var(--font-body)",
                fontWeight: isCurrent ? 700 : 500,
                fontSize: "0.75rem",
                cursor: "pointer",
                transition: "background-color 120ms ease, transform var(--t-fast) var(--ease-out)",
              }}
            >
              {st.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
