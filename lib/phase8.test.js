/**
 * lib/phase8.test.js
 *
 * Tests for Phase 8: Retention rules, backup generation, and sales CSV formatting.
 * Uses Node's built-in test runner.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isFileExpired,
  isUnattachedExpired,
  isCollectedOrderFileExpired,
  isBackupStale,
} from "./retention.js";
import { formatBackupJson, generateSalesCsv } from "./backup.js";

describe("Phase 8: File Retention Logic", () => {
  const now = new Date("2026-11-21T12:00:00Z");

  it("checks file expiration against delete_after", () => {
    // 1 hour in the past -> expired
    const pastFile = {
      id: "f-1",
      delete_after: new Date(now.getTime() - 3600 * 1000).toISOString(),
    };
    assert.equal(isFileExpired(pastFile, now), true);

    // 1 hour in the future -> not expired
    const futureFile = {
      id: "f-2",
      delete_after: new Date(now.getTime() + 3600 * 1000).toISOString(),
    };
    assert.equal(isFileExpired(futureFile, now), false);

    // Already marked deleted -> expired
    const deletedFile = {
      id: "f-3",
      delete_after: new Date(now.getTime() + 3600 * 1000).toISOString(),
      deleted_at: new Date(now.getTime() - 1000).toISOString(),
    };
    assert.equal(isFileExpired(deletedFile, now), true);
  });

  it("identifies unattached uploads older than 24 hours", () => {
    // Unattached, created 25 hours ago -> expired
    const oldUnattached = {
      id: "f-4",
      order_id: null,
      created_at: new Date(now.getTime() - 25 * 3600 * 1000).toISOString(),
    };
    assert.equal(isUnattachedExpired(oldUnattached, now), true);

    // Unattached, created 2 hours ago -> NOT expired
    const recentUnattached = {
      id: "f-5",
      order_id: null,
      created_at: new Date(now.getTime() - 2 * 3600 * 1000).toISOString(),
    };
    assert.equal(isUnattachedExpired(recentUnattached, now), false);

    // Attached to an order -> NOT unattached expired
    const attachedFile = {
      id: "f-6",
      order_id: "order-123",
      created_at: new Date(now.getTime() - 48 * 3600 * 1000).toISOString(),
    };
    assert.equal(isUnattachedExpired(attachedFile, now), false);
  });

  it("identifies files of collected orders older than 24 hours", () => {
    const file = { id: "f-7", file_path: "files/doc.pdf" };

    // Collected 26 hours ago -> expired
    const collectedOld = {
      status: "collected",
      completed_at: new Date(now.getTime() - 26 * 3600 * 1000).toISOString(),
    };
    assert.equal(isCollectedOrderFileExpired(file, collectedOld, now), true);

    // Collected 2 hours ago -> NOT expired
    const collectedRecent = {
      status: "collected",
      completed_at: new Date(now.getTime() - 2 * 3600 * 1000).toISOString(),
    };
    assert.equal(isCollectedOrderFileExpired(file, collectedRecent, now), false);

    // In progress -> NOT expired
    const inProgress = {
      status: "in_progress",
      completed_at: null,
    };
    assert.equal(isCollectedOrderFileExpired(file, inProgress, now), false);
  });

  it("checks 8-day backup staleness rule", () => {
    // Null backup date -> stale
    assert.equal(isBackupStale(null, now).isStale, true);

    // Backup 2 days ago -> fresh (not stale)
    const freshDate = new Date(now.getTime() - 2 * 24 * 3600 * 1000).toISOString();
    const freshRes = isBackupStale(freshDate, now);
    assert.equal(freshRes.isStale, false);
    assert.equal(freshRes.daysAgo, 2);

    // Backup 9 days ago -> stale (should trigger red card on dashboard)
    const staleDate = new Date(now.getTime() - 9 * 24 * 3600 * 1000).toISOString();
    const staleRes = isBackupStale(staleDate, now);
    assert.equal(staleRes.isStale, true);
    assert.equal(staleRes.daysAgo, 9);
  });
});

describe("Phase 8: Backup JSON and Sales CSV Formatters", () => {
  it("structures complete backup JSON without binary blobs", () => {
    const mockData = {
      services: [
        {
          id: "srv-1",
          slug: "flex-board",
          name_gu: "ફ્લેક્સ બોર્ડ",
          pricing_mode: "no_price",
        },
      ],
      categories: [{ id: "cat-1", slug: "printing", name_gu: "પ્રિન્ટીંગ" }],
      options: [{ id: "opt-1", name_gu: "સ્ટેન્ડર્ડ" }],
      fields: [{ id: "f-1", key: "size_spec", label_gu: "સાઈઝ" }],
      settings: { shop_name_gu: "ચામુંડા કોમ્પ્યુટર", phone: "9998481954" },
      orders: [
        {
          id: "ord-1",
          token: "K7P2QX",
          customer_name: "રમેશભાઈ",
          phone: "9876543210",
          total_price: 150,
          payment_status: "paid",
        },
      ],
    };

    const backup = formatBackupJson(mockData);
    assert.equal(backup.version, "1.0");
    assert.ok(backup.generated_at);
    assert.equal(backup.catalog.services.length, 1);
    assert.equal(backup.catalog.services[0].slug, "flex-board");
    assert.equal(backup.orders.length, 1);
    assert.equal(backup.orders[0].token, "K7P2QX");
    assert.equal(backup.settings.phone, "9998481954");
  });

  it("generates well-escaped CSV with proper headers", () => {
    const orders = [
      {
        token: "ABC123",
        created_at: "2026-11-21T10:00:00Z",
        customer_name: 'Prajapati, "Sanjay"',
        phone: "9998481954",
        service_name_gu: "ઝેરોક્સ",
        total_price: 16,
        payment_method: "cash",
        payment_status: "paid",
        status: "ready",
      },
    ];

    const csv = generateSalesCsv(orders);
    const lines = csv.split("\r\n");

    assert.equal(lines.length, 2);
    assert.ok(lines[0].startsWith("Token,Date,Customer Name"));
    assert.ok(lines[1].includes("ABC123"));
    // Escaped quotes and commas
    assert.ok(lines[1].includes('"Prajapati, ""Sanjay"""'));
    assert.ok(lines[1].includes("16"));
  });
});
