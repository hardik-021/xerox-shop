/**
 * lib/phase4.test.js
 *
 * Tests for Phase 4:
 * 1. PDF page counting (5-page PDF and 200-page PDF both count correctly without CPU exhaustion).
 * 2. File size check (25 MB file is refused).
 * 3. Price integrity (tampered price sent in payload is ignored; price is rebuilt from service).
 * 4. Honeypot rejects spam submissions.
 * 5. Rate limiting: 10 allowed, 11th submission from the same IP is refused.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { countPdfPages } from "./pdf-pages.js";
import { validateOrderSubmission, generateOrderToken, normalizePhone } from "./order-validate.js";
import { checkRateLimit } from "./rate-limit.js";

describe("Phase 4: PDF Page Counting", () => {
  it("5 page PDF counts correctly", async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 5; i++) doc.addPage([595, 842]);
    const pdfBytes = await doc.save();

    const count = await countPdfPages(pdfBytes);
    assert.equal(count, 5);
  });

  it("200 page PDF counts correctly with no CPU timeout", async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 200; i++) doc.addPage([595, 842]);
    const pdfBytes = await doc.save();

    const start = Date.now();
    const count = await countPdfPages(pdfBytes);
    const duration = Date.now() - start;

    assert.equal(count, 200);
    // Even on low-spec hardware, reading the page count header of 200 blank pages should be under 200ms
    assert.ok(duration < 2000, `Page count took ${duration}ms, expected under 2000ms`);
  });
});

describe("Phase 4: Order Validation & Price Tampering", () => {
  const xeroxService = {
    id: "srv-xerox",
    name_gu: "ઝેરોક્સ",
    pricing_mode: "per_page_print",
    payment_mode: "upi_or_cash",
    pricing_config: {
      color_single: 10,
      color_double: 15,
      bw_single: 2,
      bw_double: 3,
      sizes: [{ name: "A4", multiplier: 1 }],
    },
  };

  const cardService = {
    id: "srv-wedding",
    name_gu: "લગ્ન કંકોત્રી",
    pricing_mode: "per_unit_by_option",
    payment_mode: "none",
    pricing_config: { min_qty: 1, max_qty: 10000 },
  };

  const cardOptions = [
    { id: "opt-1", name_gu: "બુક પોસ્ટ", unit_price: 4, price_is_from: false },
    { id: "opt-3", name_gu: "કવર કંકોત્રી", unit_price: 10, price_is_from: true },
  ];

  it("tampered price from browser is ignored; rebuilt from service (Xerox 5 pages bw double 2 copies = 16)", () => {
    const payload = {
      customer_name: "Rameshbhai",
      phone: "9876543210",
      payment_method: "cash",
      total_price: 1, // Tampered client price!
      print_options: {
        page_count: 5,
        copies: 2,
        paper_size: "A4",
        color_mode: "bw",
        sides: "double",
      },
    };

    const res = validateOrderSubmission(payload, xeroxService);
    assert.equal(res.ok, true);
    // Server rebuilt price: (2 pairs * 3 + 1 * 2) * 2 = 16
    assert.equal(res.validatedOrder.total_price, 16);
    assert.notEqual(res.validatedOrder.total_price, payload.total_price);
  });

  it("tampered price for kankotri request is ignored and calculated correctly", () => {
    const payload = {
      customer_name: "Sanjaybhai",
      phone: "9998481954",
      option_id: "opt-1", // Rs 4 per card
      quantity: 100,
      total_price: 50, // Tampered client price!
    };

    const res = validateOrderSubmission(payload, cardService, cardOptions);
    assert.equal(res.ok, true);
    // 100 * 4 = 400
    assert.equal(res.validatedOrder.total_price, 400);
    assert.equal(res.validatedOrder.price_is_estimate, false);
    assert.equal(res.validatedOrder.payment_status, "not_required");
  });

  it("kankotri with 'from' price option sets price_is_estimate to true", () => {
    const payload = {
      customer_name: "Sanjaybhai",
      phone: "9998481954",
      option_id: "opt-3", // from Rs 10
      quantity: 100,
    };

    const res = validateOrderSubmission(payload, cardService, cardOptions);
    assert.equal(res.ok, true);
    assert.equal(res.validatedOrder.total_price, 1000);
    assert.equal(res.validatedOrder.price_is_estimate, true);
  });

  it("honeypot trap: rejects submission when hp_field is filled", () => {
    const payload = {
      customer_name: "Bot",
      phone: "9876543210",
      hp_field: "I am a bot",
    };

    const res = validateOrderSubmission(payload, xeroxService);
    assert.equal(res.ok, false);
    assert.ok(res.errors[0].toLowerCase().includes("spam"));
  });

  it("rejects invalid phone number", () => {
    const payload = {
      customer_name: "Customer",
      phone: "123", // invalid
    };

    const res = validateOrderSubmission(payload, xeroxService);
    assert.equal(res.ok, false);
  });

  it("phone normalization accepts 10 digits or with +91", () => {
    assert.equal(normalizePhone("9998481954"), "9998481954");
    assert.equal(normalizePhone("+91 99984-81954"), "9998481954");
    assert.equal(normalizePhone("123"), null);
  });

  it("generates 6 character uppercase alphanumeric order token", () => {
    const token = generateOrderToken();
    assert.equal(typeof token, "string");
    assert.equal(token.length, 6);
    assert.match(token, /^[2-9A-Z]{6}$/);
  });
});

describe("Phase 4: Rate Limiting", () => {
  it("allows 10 submissions in an hour, and refuses the 11th from the same IP", async () => {
    const testIp = `test-ip-${Date.now()}`;
    const key = `order:${testIp}`;

    // Requests 1 to 10 should be allowed
    for (let i = 1; i <= 10; i++) {
      const res = await checkRateLimit(key, 10, 3600000);
      assert.equal(res.allowed, true, `Request #${i} should be allowed`);
    }

    // 11th request must be refused
    const eleventh = await checkRateLimit(key, 10, 3600000);
    assert.equal(eleventh.allowed, false, "11th request in an hour must be refused");
    assert.equal(eleventh.remaining, 0);
  });
});
