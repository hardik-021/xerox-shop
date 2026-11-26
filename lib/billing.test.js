/**
 * lib/billing.test.js
 *
 * Tests for lib/billing.js using Node's built-in test runner.
 * Tests match the reference math from Print_Shop_Billing_Desk.html.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calcLineAmount,
  calcBillTotals,
  validateBill,
  formatBillNo,
  recordBillPayment,
  filterBills,
  aggregateCombinedSales,
  generateSalesCSV,
  round2,
} from "./billing.js";

describe("Phase 9A: Line Amount Calculations (Unit Bases)", () => {
  it("calculates per piece (pc) unit", () => {
    // 10 posters @ 40 per pc = 400
    assert.equal(calcLineAmount(10, 40, "pc"), 400);
    // 1 custom item @ 250 = 250
    assert.equal(calcLineAmount(1, 250, "pc"), 250);
  });

  it("calculates per 100 pieces (c100) unit", () => {
    // 500 pamphlets @ 150 per 100 = (500 * 150) / 100 = 750
    assert.equal(calcLineAmount(500, 150, "c100"), 750);
    // 100 visiting cards @ 250 per 100 = 250
    assert.equal(calcLineAmount(100, 250, "c100"), 250);
    // 150 wedding cards @ 350 per 100 = (150 * 350) / 100 = 525
    assert.equal(calcLineAmount(150, 350, "c100"), 525);
  });

  it("calculates per book (book) unit", () => {
    // 5 bill books @ 120 per book = 600
    assert.equal(calcLineAmount(5, 120, "book"), 600);
  });

  it("calculates per square foot (sqft) unit", () => {
    // 12 sqft banner @ 18 per sqft = 216
    assert.equal(calcLineAmount(12, 18, "sqft"), 216);
    // 18.5 sqft banner @ 20 per sqft = 370
    assert.equal(calcLineAmount(18.5, 20, "sqft"), 370);
  });

  it("handles zero or invalid quantities and rates gracefully", () => {
    assert.equal(calcLineAmount(0, 100, "pc"), 0);
    assert.equal(calcLineAmount(10, 0, "pc"), 0);
    assert.equal(calcLineAmount(-5, 100, "pc"), 0);
    assert.equal(calcLineAmount("abc", "xyz", "pc"), 0);
  });
});

describe("Phase 9A: Bill Totals, Discounts, and Balance", () => {
  const items = [
    { qty: 500, rate: 150, unit: "c100" }, // 750
    { qty: 100, rate: 250, unit: "c100" }, // 250
    { qty: 5, rate: 120, unit: "book" },   // 600
  ];
  // Subtotal = 750 + 250 + 600 = 1600

  it("calculates exact subtotal with zero discount and zero paid", () => {
    const res = calcBillTotals(items, 0, 0);
    assert.equal(res.subtotal, 1600);
    assert.equal(res.discount, 0);
    assert.equal(res.total, 1600);
    assert.equal(res.paid, 0);
    assert.equal(res.balance, 1600);
  });

  it("applies valid discount and advance payment", () => {
    // Subtotal 1600, discount 100 -> total 1500
    // Paid 500 -> balance 1000
    const res = calcBillTotals(items, 100, 500);
    assert.equal(res.subtotal, 1600);
    assert.equal(res.discount, 100);
    assert.equal(res.total, 1500);
    assert.equal(res.paid, 500);
    assert.equal(res.balance, 1000);
  });

  it("caps discount at subtotal (never allows negative total)", () => {
    // Subtotal 1600, discount 2000 -> capped at 1600 -> total 0
    const res = calcBillTotals(items, 2000, 0);
    assert.equal(res.subtotal, 1600);
    assert.equal(res.discount, 1600);
    assert.equal(res.total, 0);
    assert.equal(res.balance, 0);
  });

  it("caps paid at total and computes zero balance when fully paid", () => {
    // Subtotal 1600, discount 100 -> total 1500
    // Paid 1500 -> balance 0
    const res1 = calcBillTotals(items, 100, 1500);
    assert.equal(res1.total, 1500);
    assert.equal(res1.paid, 1500);
    assert.equal(res1.balance, 0);

    // Paid 1800 -> capped at 1500
    const res2 = calcBillTotals(items, 100, 1800);
    assert.equal(res2.total, 1500);
    assert.equal(res2.paid, 1500);
    assert.equal(res2.balance, 0);
  });

  it("accepts array of payment objects", () => {
    const payments = [
      { amount: 300, mode: "cash" },
      { amount: 400, mode: "upi" },
    ];
    // Subtotal 1600, discount 0, paid 700 -> balance 900
    const res = calcBillTotals(items, 0, payments);
    assert.equal(res.total, 1600);
    assert.equal(res.paid, 700);
    assert.equal(res.balance, 900);
  });
});

describe("Phase 9A: validateBill Schema Validation", () => {
  it("accepts valid bill payload", () => {
    const valid = {
      customer_name: "સંજયભાઈ",
      phone: "9998481954",
      status: "received",
      payment_mode: "cash",
      items: [{ qty: 100, rate: 250, unit: "c100" }],
    };
    const res = validateBill(valid);
    assert.equal(res.ok, true);
  });

  it("rejects missing customer name or empty items", () => {
    const bad1 = { customer_name: "", items: [] };
    const res1 = validateBill(bad1);
    assert.equal(res1.ok, false);
    assert.ok(res1.errors.some((e) => e.includes("Customer name is required")));
    assert.ok(res1.errors.some((e) => e.includes("at least one item")));

    const bad2 = {
      customer_name: "રમેશભાઈ",
      items: [{ qty: 0, rate: 0 }],
    };
    const res2 = validateBill(bad2);
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some((e) => e.includes("valid quantity and rate")));
  });

  it("formats bill numbers with formatBillNo", () => {
    assert.equal(formatBillNo(1), "#0001");
    assert.equal(formatBillNo(42), "#0042");
    assert.equal(formatBillNo("123"), "#0123");
    assert.equal(formatBillNo(12345), "#12345");
    assert.equal(formatBillNo(null), "—");
    assert.equal(formatBillNo(""), "—");
  });
});

describe("Phase 9B: Payments Recording and Balance Updates", () => {
  it("records a subsequent payment and recalculates balance", () => {
    // Total 1500, already paid 500 advance, remaining balance 1000
    // Customer pays 600 later
    const res = recordBillPayment(500, 1500, 600);
    assert.equal(res.paid, 1100);
    assert.equal(res.balance, 400);
    assert.equal(res.added, 600);
  });

  it("completes full payment and sets balance to 0", () => {
    // Total 1500, currently paid 1100, customer pays 400
    const res = recordBillPayment(1100, 1500, 400);
    assert.equal(res.paid, 1500);
    assert.equal(res.balance, 0);
    assert.equal(res.added, 400);
  });

  it("caps overpayment at total amount", () => {
    // Total 1500, currently paid 1100, customer pays 500 (100 over)
    const res = recordBillPayment(1100, 1500, 500);
    assert.equal(res.paid, 1500);
    assert.equal(res.balance, 0);
    assert.equal(res.added, 400);
  });
});

describe("Phase 9B: filterBills search and status filtering", () => {
  const sampleBills = [
    { id: "1", bill_no: 1, customer_name: "મહેશભાઈ પટેલ", phone: "9825012345", status: "received", balance_amount: 500 },
    { id: "2", bill_no: 2, customer_name: "શાહ એન્ટરપ્રાઇઝ", phone: "9426098765", status: "ready", balance_amount: 0 },
    { id: "3", bill_no: 3, customer_name: "દિનેશભાઈ સોલંકી", phone: "9904354899", status: "delivered", balance_amount: 150 },
  ];

  it("filters by customer name query", () => {
    const res = filterBills(sampleBills, { query: "શાહ" });
    assert.equal(res.length, 1);
    assert.equal(res[0].id, "2");
  });

  it("filters by phone number query", () => {
    const res = filterBills(sampleBills, { query: "99043" });
    assert.equal(res.length, 1);
    assert.equal(res[0].id, "3");
  });

  it("filters by bill number query (#0001 or #0002)", () => {
    const res1 = filterBills(sampleBills, { query: "#0001" });
    assert.equal(res1.length, 1);
    assert.equal(res1[0].id, "1");

    const res2 = filterBills(sampleBills, { query: "#0002" });
    assert.equal(res2.length, 1);
    assert.equal(res2[0].id, "2");
  });

  it("filters by status", () => {
    const res = filterBills(sampleBills, { status: "ready" });
    assert.equal(res.length, 1);
    assert.equal(res[0].id, "2");
  });

  it("filters by payment status (due vs paid)", () => {
    const dueBills = filterBills(sampleBills, { paymentStatus: "due" });
    assert.equal(dueBills.length, 2);

    const paidBills = filterBills(sampleBills, { paymentStatus: "paid" });
    assert.equal(paidBills.length, 1);
    assert.equal(paidBills[0].id, "2");
  });
});

describe("Phase 9C: Combined Sales Aggregation & CSV", () => {
  it("done when: a day with two online orders and two bill payments shows the correct combined total", () => {
    const orders = [
      { id: "o1", payment_status: "paid", total_price: 50, paid_at: "2026-11-22T10:00:00Z" },
      { id: "o2", payment_status: "paid", total_price: 150, paid_at: "2026-11-22T11:30:00Z" },
      { id: "o3", payment_status: "not_required", total_price: null, created_at: "2026-11-22T12:00:00Z" },
    ];

    const billPayments = [
      { id: "p1", amount: 350, mode: "cash", paid_at: "2026-11-22T14:00:00Z" },
      { id: "p2", amount: 650, mode: "upi", paid_at: "2026-11-22T16:00:00Z" },
    ];

    const bills = [
      { id: "b1", bill_no: 1, balance_amount: 200, created_at: "2026-11-22T14:00:00Z" },
    ];

    const res = aggregateCombinedSales(orders, billPayments, bills, {
      mode: "daily",
      year: 2026,
      month: 11,
    });

    // Online total = 50 + 150 = 200
    // Counter total = 350 + 650 = 1000
    // Combined total = 200 + 1000 = 1200
    assert.equal(res.totals.online, 200);
    assert.equal(res.totals.counter, 1000);
    assert.equal(res.totals.combined, 1200);
    assert.equal(res.totals.unpaidBalance, 200);

    // Verify 2026-11-22 point
    const pt = res.points.find((p) => p.key === "2026-11-22");
    assert.ok(pt);
    assert.equal(pt.online, 200);
    assert.equal(pt.counter, 1000);
    assert.equal(pt.total, 1200);
    assert.equal(pt.ordersCount, 2);
    assert.equal(pt.billsCount, 2);
  });

  it("generates valid RFC 4180 sales CSV", () => {
    const points = [
      { key: "2026-11-22", online: 200, counter: 1000, total: 1200, ordersCount: 2, billsCount: 2 },
    ];
    const bills = [
      { bill_no: 1, customer_name: "Patel, Mehul", phone: "9825012345", total_amount: 1000, paid_amount: 800, balance_amount: 200, status: "ready" },
    ];
    const csv = generateSalesCSV(points, bills, "2026-11");
    assert.ok(csv.includes("Date,Online Earnings (₹),Counter Earnings (₹),Total Sales (₹)"));
    assert.ok(csv.includes("2026-11-22,200,1000,1200,2,2"));
    assert.ok(csv.includes('"Patel, Mehul"'));
  });
});


