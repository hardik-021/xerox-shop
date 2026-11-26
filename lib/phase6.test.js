import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateTodayEarnings,
  isFileExpired,
  countWaitingOrders,
  filterOrders,
} from "./owner-orders.js";

describe("Phase 6: Owner Orders Business Logic", () => {
  const today = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();

  it("calculates today's earnings from paid orders only", () => {
    const orders = [
      { id: "1", total_price: 150, payment_status: "paid", paid_at: today },
      { id: "2", total_price: 80, payment_status: "paid", paid_at: today },
      { id: "3", total_price: 200, payment_status: "unpaid", paid_at: null }, // unpaid
      { id: "4", total_price: 50, payment_status: "paid", paid_at: yesterday }, // yesterday
      { id: "5", total_price: null, payment_status: "not_required", paid_at: null }, // request
    ];

    const earnings = calculateTodayEarnings(orders, today);
    assert.strictEqual(earnings, 230); // 150 + 80
  });

  it("checks file expiration accurately against keep hours", () => {
    const now = Date.now();
    const activeFile = { delete_after: new Date(now + 3600000).toISOString() }; // in 1 hour
    const expiredFile = { delete_after: new Date(now - 3600000).toISOString() }; // 1 hour ago
    const deletedFile = { delete_after: new Date(now + 3600000).toISOString(), deleted_at: new Date().toISOString() };

    assert.strictEqual(isFileExpired(activeFile, now), false);
    assert.strictEqual(isFileExpired(expiredFile, now), true);
    assert.strictEqual(isFileExpired(deletedFile, now), true);
  });

  it("counts waiting orders requiring owner attention", () => {
    const orders = [
      { status: "submitted" },
      { status: "pending" },
      { status: "in_progress" },
      { status: "ready" },
      { status: "collected" },
      { status: "done" },
    ];

    assert.strictEqual(countWaitingOrders(orders), 3);
  });

  it("separates orders into Online and Cash queues cleanly", () => {
    const orders = [
      { id: "1", payment_method: "upi", status: "pending" },
      { id: "2", payment_method: "cash", status: "pending" },
      { id: "3", payment_method: "cash", status: "ready" },
      { id: "4", payment_method: null, payment_status: "not_required", status: "pending" }, // request
    ];

    const online = filterOrders(orders, { paymentTab: "online" });
    const cash = filterOrders(orders, { paymentTab: "cash" });

    assert.strictEqual(online.length, 1);
    assert.strictEqual(online[0].id, "1");

    assert.strictEqual(cash.length, 3); // 2 cash + 1 request
  });

  it("filters orders by status (active vs ready vs done)", () => {
    const orders = [
      { id: "1", status: "pending" },
      { id: "2", status: "in_progress" },
      { id: "3", status: "ready" },
      { id: "4", status: "collected" },
    ];

    const active = filterOrders(orders, { statusFilter: "active" });
    const ready = filterOrders(orders, { statusFilter: "ready" });
    const done = filterOrders(orders, { statusFilter: "done" });

    assert.strictEqual(active.length, 2);
    assert.strictEqual(ready.length, 1);
    assert.strictEqual(done.length, 1);
  });
});
