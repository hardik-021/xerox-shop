"use client";

import { useState, useEffect } from "react";
import OrderSlip from "./OrderSlip.js";
import StatusTracker from "./StatusTracker.js";
import { startPolling, vibrate } from "../lib/motion.js";

/**
 * components/OrderStatusClient.js
 *
 * Client-side order tracking wrapper implementing Moment 7:
 * - Checks for changes every 10 seconds while the tab is visible.
 * - Pauses immediately when tab is hidden (document.hidden).
 * - Stops completely when status is "collected".
 * - Slows to 30 seconds after 5 minutes with no change.
 * - Updates browser tab title (e.g. "Ready: K7P2QX").
 * - Triggers green stamp and vibration when status reaches "ready".
 */
export default function OrderStatusClient({ initialOrder, locale = "gu" }) {
  const [order, setOrder] = useState(initialOrder);

  // Tab Title Update per Moment 7
  useEffect(() => {
    if (!order?.token) return;
    const statusLabels = {
      submitted: locale === "gu" ? "ઓર્ડર મળ્યો" : "Order Placed",
      pending: locale === "gu" ? "પેન્ડિંગ" : "Pending",
      in_progress: locale === "gu" ? "કામ ચાલુ" : "In Progress",
      ready: locale === "gu" ? "તૈયાર" : "Ready",
      collected: locale === "gu" ? "સ્વીકારાયેલ" : "Collected",
      done: locale === "gu" ? "પૂર્ણ" : "Done",
    };
    const label = statusLabels[order.status] || order.status;
    document.title = `${label}: ${order.token}`;
  }, [order?.status, order?.token, locale]);

  // Intelligent Polling per Moment 7
  useEffect(() => {
    if (!order?.token) return;

    const stop = startPolling(
      async () => {
        try {
          const res = await fetch(`/api/orders/${order.token}`);
          if (res.ok) {
            const data = await res.json();
            return data.order || null;
          }
        } catch {
          // Network errors ignored in polling loop
        }
        return null;
      },
      {
        baseInterval: 10000, // 10s default
        slowInterval: 30000, // 30s slow interval
        slowAfterMs: 300000, // 5 min threshold
        onData: (updated) => {
          if (!updated) return;
          setOrder((prev) => {
            if (prev.status !== updated.status) {
              if (updated.status === "ready") {
                vibrate([30, 50, 30]);
              }
            }
            return updated;
          });
        },
        isStopped: (o) => o?.status === "collected" || o?.status === "done",
      }
    );

    return () => stop();
  }, [order?.token]);

  return (
    <div>
      {/* Status Tracker with ink fill */}
      <div
        className="sheet"
        style={{
          padding: "20px",
          backgroundColor: "var(--color-sheet)",
          marginBottom: "24px",
        }}
      >
        <h2
          style={{
            fontSize: "1.125rem",
            fontWeight: 700,
            margin: "0 0 12px",
            textAlign: "center",
          }}
        >
          {locale === "gu" ? "ઓર્ડર સ્ટેટસ" : "Order Status"}
        </h2>
        <StatusTracker status={order.status} locale={locale} />
      </div>

      {/* Printed Ticket Order Slip with slot, line feed printout, token scramble, and stamp thunk */}
      <OrderSlip order={order} locale={locale} />
    </div>
  );
}
