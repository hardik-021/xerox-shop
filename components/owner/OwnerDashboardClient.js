"use client";

import { useState, useEffect, useRef } from "react";
import OrderRow from "./OrderRow.js";
import {
  calculateTodayEarnings,
  countWaitingOrders,
  filterOrders,
} from "../../lib/owner-orders.js";
import { odometer, playChime, isReducedMotion } from "../../lib/motion.js";

/**
 * components/owner/OwnerDashboardClient.js
 *
 * Full Owner Orders & Requests Dashboard per Design.md & Architecture.md:
 * - Live queue for every order and request.
 * - Refreshes every 8 seconds while tab is visible.
 * - New items get yellow highlight + Web Audio chime alert.
 * - Mute switch remembered in localStorage.
 * - Tab title shows count, e.g. "(3) Orders".
 * - Desktop: side-by-side columns (Online payments | Cash).
 * - Phone: two tabs with count badges.
 * - Counters roll to new numbers in 300ms.
 */
export default function OwnerDashboardClient({
  initialOrders = [],
  locale = "gu",
  t,
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [newOrderIds, setNewOrderIds] = useState(new Set());
  const [isMuted, setIsMuted] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState("online"); // 'online' | 'cash'
  const [serviceFilter, setServiceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fetchError, setFetchError] = useState("");

  const ordersRef = useRef(orders);
  const isMutedRef = useRef(isMuted);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Counters
  const waitingCount = countWaitingOrders(orders);
  const todayEarnings = calculateTodayEarnings(orders);

  const [dispWaiting, setDispWaiting] = useState(waitingCount);
  const [dispEarnings, setDispEarnings] = useState(todayEarnings);

  // Backup status
  const [lastBackup, setLastBackup] = useState(null);
  const [isBackupRed, setIsBackupRed] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);

  useEffect(() => {
    async function fetchBackupStatus() {
      try {
        const res = await fetch("/api/owner/backup?status=1");
        if (res.ok) {
          const data = await res.json();
          setLastBackup(data.last_backup);
          setIsBackupRed(data.is_stale);
        }
      } catch {
        // Ignore
      }
    }
    fetchBackupStatus();
  }, []);

  function handleDownloadBackup(format = "json") {
    setDownloadingBackup(true);
    window.location.href = `/api/owner/backup?format=${format}`;
    setTimeout(() => {
      setDownloadingBackup(false);
      setLastBackup(new Date().toISOString());
      setIsBackupRed(false);
    }, 2000);
  }

  // Initialize Mute Setting from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("owner_mute_chime");
      if (saved === "1") setIsMuted(true);
    } catch {
      // Ignore localStorage restrictions
    }
  }, []);

  function toggleMute() {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("owner_mute_chime", next ? "1" : "0");
      } catch {
        // Ignore
      }
      return next;
    });
  }

  // Update browser tab title: "(3) Orders"
  useEffect(() => {
    const titleText =
      locale === "gu"
        ? `(${waitingCount}) ઓર્ડર — ચામુંડા કોમ્પ્યુટર`
        : `(${waitingCount}) Orders — Chamunda Computer`;
    document.title = titleText;
  }, [waitingCount, locale]);

  // Rolling odometer counters in 300ms
  useEffect(() => {
    if (isReducedMotion()) {
      setDispWaiting(waitingCount);
      return;
    }
    const cancel = odometer(setDispWaiting, dispWaiting, waitingCount, 300);
    return () => cancel();
  }, [waitingCount]);

  useEffect(() => {
    if (isReducedMotion()) {
      setDispEarnings(todayEarnings);
      return;
    }
    const cancel = odometer(setDispEarnings, dispEarnings, todayEarnings, 300);
    return () => cancel();
  }, [todayEarnings]);

  // 8-second Polling Loop while tab is visible (also fetches immediately on mount)
  useEffect(() => {
    let timer = null;
    let isMounted = true;

    async function poll() {
      if (!isMounted) return;
      if (document.hidden) {
        timer = setTimeout(poll, 8000);
        return;
      }

      try {
        const res = await fetch("/api/owner/orders", { cache: "no-store" });
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          if (isMounted) {
            setFetchError(
              `Orders sync error (${res.status}): ${errData?.error || res.statusText || "Request failed"}`
            );
          }
          return;
        }

        const data = await res.json();
        if (!isMounted) return;
        setFetchError("");

        if (Array.isArray(data.orders)) {
          const prevList = ordersRef.current;
          const existingIds = new Set(prevList.map((o) => o.id));
          const newlyArrived =
            prevList.length > 0
              ? data.orders.filter((o) => !existingIds.has(o.id))
              : [];

          if (newlyArrived.length > 0) {
            if (!isMutedRef.current) {
              playChime();
            }

            const newIds = new Set(newlyArrived.map((o) => o.id));
            setNewOrderIds(newIds);
            setTimeout(() => {
              if (isMounted) setNewOrderIds(new Set());
            }, 2000);
          }

          setOrders(data.orders);
        }
      } catch {
        if (isMounted) setFetchError("Network error while loading orders.");
      } finally {
        if (isMounted) {
          timer = setTimeout(poll, 8000);
        }
      }
    }

    // Immediate sync on mount so orders never stay stale or empty
    poll();

    const handleVisibility = () => {
      if (!document.hidden) {
        if (timer) clearTimeout(timer);
        poll();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Status Change Handler
  async function handleStatusChange(orderId, newStatus) {
    try {
      const res = await fetch(`/api/owner/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.order) {
          setOrders((prev) =>
            prev.map((o) => (o.id === orderId ? data.order : o))
          );
        }
      }
    } catch {
      // Ignore network errors
    }
  }

  // Mark Paid Handler
  async function handleMarkPaid(orderId) {
    try {
      const res = await fetch(`/api/owner/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mark_paid: true }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.order) {
          setOrders((prev) =>
            prev.map((o) => (o.id === orderId ? data.order : o))
          );
        }
      }
    } catch {
      // Ignore network errors
    }
  }

  // Split queues
  const onlineOrders = filterOrders(orders, {
    paymentTab: "online",
    serviceFilter,
    statusFilter,
  });

  const cashOrders = filterOrders(orders, {
    paymentTab: "cash",
    serviceFilter,
    statusFilter,
  });

  return (
    <div>
      {fetchError && (
        <div
          role="alert"
          style={{
            backgroundColor: "var(--color-riso-pink)",
            color: "#000",
            border: "2px solid var(--color-toner)",
            padding: "10px 14px",
            marginBottom: "16px",
            fontWeight: 700,
            fontSize: "0.875rem",
          }}
        >
          ⚠ {fetchError}
        </div>
      )}
      {/* ── Top Summary Header Cards (Design.md) ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        {/* Waiting Card */}
        <div
          className="sheet"
          style={{
            padding: "16px",
            backgroundColor: "var(--color-sheet)",
            borderLeft: "6px solid var(--color-riso-yellow)",
          }}
        >
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              color: "var(--color-muted)",
              display: "block",
            }}
          >
            {t.owner.waiting}
          </span>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "2rem",
              color: "var(--color-toner)",
              lineHeight: 1.1,
              marginTop: "4px",
            }}
          >
            {dispWaiting}
          </div>
        </div>

        {/* Today's Earnings Card */}
        <div
          className="sheet"
          style={{
            padding: "16px",
            backgroundColor: "var(--color-sheet)",
            borderLeft: "6px solid var(--color-riso-green)",
          }}
        >
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              color: "var(--color-muted)",
              display: "block",
            }}
          >
            {t.owner.todayEarnings}
          </span>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "2rem",
              color: "var(--color-toner)",
              lineHeight: 1.1,
              marginTop: "4px",
            }}
          >
            ₹{dispEarnings}
          </div>
        </div>

        {/* Last Backup Card per Design.md */}
        <div
          className="sheet"
          style={{
            padding: "16px",
            backgroundColor: "var(--color-sheet)",
            borderLeft: `6px solid ${isBackupRed ? "var(--color-error)" : "var(--color-riso-blue)"}`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: isBackupRed ? "var(--color-error)" : "var(--color-muted)",
                  display: "block",
                }}
              >
                {t.owner.lastBackup}
              </span>
              <div
                style={{
                  fontSize: "0.9375rem",
                  fontWeight: 700,
                  color: isBackupRed ? "var(--color-error)" : "var(--color-toner)",
                  marginTop: "6px",
                }}
              >
                {lastBackup
                  ? new Date(lastBackup).toLocaleDateString(locale === "gu" ? "gu-IN" : "en-IN", {
                      day: "numeric",
                      month: "short",
                    })
                  : (locale === "gu" ? "બેકઅપ નથી" : "No backup")}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <button
                type="button"
                onClick={() => handleDownloadBackup("json")}
                disabled={downloadingBackup}
                title={locale === "gu" ? "સંપૂર્ણ બેકઅપ JSON ડાઉનલોડ કરો" : "Download full JSON backup"}
                style={{
                  padding: "4px 8px",
                  border: "1.5px solid var(--color-toner)",
                  borderRadius: "var(--radius-btn)",
                  backgroundColor: "var(--color-sheet)",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                JSON ↓
              </button>
              <button
                type="button"
                onClick={() => handleDownloadBackup("csv")}
                disabled={downloadingBackup}
                title={locale === "gu" ? "સેલ્સ રિપોર્ટ CSV ડાઉનલોડ કરો" : "Download sales CSV report"}
                style={{
                  padding: "4px 8px",
                  border: "1.5px solid var(--color-toner)",
                  borderRadius: "var(--radius-btn)",
                  backgroundColor: "var(--color-desk)",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                CSV ↓
              </button>
            </div>
          </div>
        </div>

        {/* Chime Alert Mute Switch */}
        <div
          className="sheet"
          style={{
            padding: "16px",
            backgroundColor: "var(--color-sheet)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: "var(--color-muted)",
                display: "block",
              }}
            >
              {locale === "gu" ? "અવાજ એલર્ટ" : "Sound Alert"}
            </span>
            <span style={{ fontSize: "0.875rem", fontWeight: 600 }}>
              {isMuted ? "🔕 " + t.owner.unmuteChime : "🔔 " + t.owner.muteChime}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="tactile"
            style={{
              height: "36px",
              padding: "0 12px",
              border: "1.5px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor: isMuted
                ? "var(--color-desk)"
                : "var(--color-riso-yellow)",
              fontWeight: 700,
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
          >
            {isMuted ? "OFF" : "ON"}
          </button>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div
        className="sheet"
        style={{
          padding: "12px 16px",
          backgroundColor: "var(--color-sheet)",
          marginBottom: "20px",
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          alignItems: "center",
        }}
      >
        {/* Status Filter */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--color-muted)" }}>
            {t.owner.filterStatus}:
          </span>
          {["all", "active", "ready", "done"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className="tactile"
              style={{
                height: "30px",
                padding: "0 10px",
                border: "1.5px solid var(--color-toner)",
                borderRadius: "var(--radius-chip)",
                backgroundColor:
                  statusFilter === st
                    ? "var(--color-riso-blue)"
                    : "var(--color-sheet)",
                color: statusFilter === st ? "#FFFFFF" : "var(--color-toner)",
                fontSize: "0.75rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {st === "all"
                ? t.owner.filterAll
                : st === "active"
                ? t.owner.statusActive
                : st === "ready"
                ? t.owner.statusReady
                : t.owner.statusDone}
            </button>
          ))}
        </div>
      </div>

      {/* ── Mobile View: Two Tabs (Design.md: "On a phone, Online and Cash become two tabs") ── */}
      <div className="md:hidden" style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setActiveMobileTab("online")}
            className="tactile"
            style={{
              flex: 1,
              height: "44px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                activeMobileTab === "online"
                  ? "var(--color-riso-blue)"
                  : "var(--color-sheet)",
              color: activeMobileTab === "online" ? "#FFFFFF" : "var(--color-toner)",
              fontWeight: 700,
              fontSize: "0.875rem",
              cursor: "pointer",
            }}
          >
            {t.owner.onlineTab} ({onlineOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveMobileTab("cash")}
            className="tactile"
            style={{
              flex: 1,
              height: "44px",
              border: "2px solid var(--color-toner)",
              borderRadius: "var(--radius-btn)",
              backgroundColor:
                activeMobileTab === "cash"
                  ? "var(--color-riso-blue)"
                  : "var(--color-sheet)",
              color: activeMobileTab === "cash" ? "#FFFFFF" : "var(--color-toner)",
              fontWeight: 700,
              fontSize: "0.875rem",
              cursor: "pointer",
            }}
          >
            {t.owner.cashTab} ({cashOrders.length})
          </button>
        </div>

        <div style={{ marginTop: "16px" }}>
          {activeMobileTab === "online" ? (
            onlineOrders.length === 0 ? (
              <p style={{ color: "var(--color-muted)", fontSize: "0.875rem" }}>
                {t.owner.noOrders}
              </p>
            ) : (
              onlineOrders.map((o) => (
                <OrderRow
                  key={o.id}
                  order={o}
                  isNew={newOrderIds.has(o.id)}
                  onStatusChange={handleStatusChange}
                  onMarkPaid={handleMarkPaid}
                  locale={locale}
                  t={t}
                />
              ))
            )
          ) : cashOrders.length === 0 ? (
            <p style={{ color: "var(--color-muted)", fontSize: "0.875rem" }}>
              {t.owner.noOrders}
            </p>
          ) : (
            cashOrders.map((o) => (
              <OrderRow
                key={o.id}
                order={o}
                isNew={newOrderIds.has(o.id)}
                onStatusChange={handleStatusChange}
                onMarkPaid={handleMarkPaid}
                locale={locale}
                t={t}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Desktop View: Two Columns Side-by-Side (Design.md) ── */}
      <div
        className="hidden md:grid"
        style={{
          gridTemplateColumns: "1fr 1fr",
          gap: "24px",
          alignItems: "start",
        }}
      >
        {/* Column 1: Online Payments */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
              borderBottom: "2px solid var(--color-toner)",
              paddingBottom: "8px",
            }}
          >
            <h2 style={{ fontSize: "1.125rem", fontWeight: 700, margin: 0 }}>
              {t.owner.onlineTab}
            </h2>
            <span
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                backgroundColor: "var(--color-toner)",
                color: "#FFFFFF",
                padding: "2px 8px",
                borderRadius: "var(--radius-chip)",
              }}
            >
              {onlineOrders.length}
            </span>
          </div>

          {onlineOrders.length === 0 ? (
            <p style={{ color: "var(--color-muted)", fontSize: "0.875rem" }}>
              {t.owner.noOrders}
            </p>
          ) : (
            onlineOrders.map((o) => (
              <OrderRow
                key={o.id}
                order={o}
                isNew={newOrderIds.has(o.id)}
                onStatusChange={handleStatusChange}
                onMarkPaid={handleMarkPaid}
                locale={locale}
                t={t}
              />
            ))
          )}
        </div>

        {/* Column 2: Cash & Requests */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
              borderBottom: "2px solid var(--color-toner)",
              paddingBottom: "8px",
            }}
          >
            <h2 style={{ fontSize: "1.125rem", fontWeight: 700, margin: 0 }}>
              {t.owner.cashTab}
            </h2>
            <span
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                backgroundColor: "var(--color-toner)",
                color: "#FFFFFF",
                padding: "2px 8px",
                borderRadius: "var(--radius-chip)",
              }}
            >
              {cashOrders.length}
            </span>
          </div>

          {cashOrders.length === 0 ? (
            <p style={{ color: "var(--color-muted)", fontSize: "0.875rem" }}>
              {t.owner.noOrders}
            </p>
          ) : (
            cashOrders.map((o) => (
              <OrderRow
                key={o.id}
                order={o}
                isNew={newOrderIds.has(o.id)}
                onStatusChange={handleStatusChange}
                onMarkPaid={handleMarkPaid}
                locale={locale}
                t={t}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
