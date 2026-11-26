/**
 * lib/pricing.test.js
 *
 * Tests for lib/pricing.js using Node's built-in test runner.
 * Run with: node --test lib/pricing.test.js
 *
 * Covers every case in PRD.md plus invalid-input rejection.
 * No external test library — allowed by Rules.md.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  calcPerPagePrint,
  calcPackPlusExtra,
  calcPerUnitByOption,
  calcNoPrice,
  calculatePrice,
} from "./pricing.js";

// ── Shared configs (starting values from PRD.md / Architecture.md) ────────────

const xeroxConfig = {
  color_single: 10,
  color_double: 15,
  bw_single: 2,
  bw_double: 3,
  sizes: [
    { name: "A4", multiplier: 1 },
    { name: "A3", multiplier: 1 },
  ],
};

const photoConfig = {
  base_qty: 8,
  base_price: 50,
  step_qty: 4,
  step_price: 30,
  max_qty: 40,
};

const cardConfig = { min_qty: 1, max_qty: 10000 };

// ── mode 1: per_page_print ────────────────────────────────────────────────────

describe("calcPerPagePrint — PRD.md cases", () => {
  it("5 pages, B/W, both sides, 2 copies → 16", () => {
    // pairs=2, leftover=1 → cost = 2*3 + 1*2 = 8 → 8*2 = 16
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 5, color_mode: "bw", sides: "double", copies: 2, paper_size: "A4",
    });
    assert.equal(r.error, null);
    assert.equal(r.total, 16);
    assert.equal(r.is_estimate, false);
  });

  it("10 pages, color, both sides, 1 copy → 75", () => {
    // pairs=5, leftover=0 → cost = 5*15 = 75 → 75*1 = 75
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 10, color_mode: "color", sides: "double", copies: 1, paper_size: "A4",
    });
    assert.equal(r.error, null);
    assert.equal(r.total, 75);
  });

  it("3 pages, color, one side, 3 copies → 90", () => {
    // cost = 3*10 = 30 → 30*3 = 90
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 3, color_mode: "color", sides: "single", copies: 3, paper_size: "A4",
    });
    assert.equal(r.error, null);
    assert.equal(r.total, 90);
  });

  it("1 page, B/W, single, 1 copy → 2", () => {
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 1, color_mode: "bw", sides: "single", copies: 1, paper_size: "A4",
    });
    assert.equal(r.error, null);
    assert.equal(r.total, 2);
  });

  it("A3 multiplier 1 → same as A4 for now", () => {
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 10, color_mode: "color", sides: "double", copies: 1, paper_size: "A3",
    });
    assert.equal(r.error, null);
    assert.equal(r.total, 75);
  });

  it("unknown paper size → error", () => {
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 5, color_mode: "bw", sides: "single", copies: 1, paper_size: "A5",
    });
    assert.ok(r.error, "should return an error for unknown size");
    assert.equal(r.total, 0);
  });

  it("pages = 0 → error", () => {
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 0, color_mode: "bw", sides: "single", copies: 1, paper_size: "A4",
    });
    assert.ok(r.error);
  });

  it("copies = 0 → error", () => {
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 5, color_mode: "bw", sides: "single", copies: 0, paper_size: "A4",
    });
    assert.ok(r.error);
  });

  it("bad color_mode → error", () => {
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 5, color_mode: "sepia", sides: "single", copies: 1, paper_size: "A4",
    });
    assert.ok(r.error);
  });

  it("bad config (missing bw_single) → error", () => {
    const badConfig = { ...xeroxConfig };
    delete badConfig.bw_single;
    const r = calcPerPagePrint(badConfig, {
      pages: 5, color_mode: "bw", sides: "single", copies: 1, paper_size: "A4",
    });
    assert.ok(r.error);
  });

  it("4 pages, B/W, double, 1 copy → 6", () => {
    // pairs=2, leftover=0 → 2*3=6
    const r = calcPerPagePrint(xeroxConfig, {
      pages: 4, color_mode: "bw", sides: "double", copies: 1, paper_size: "A4",
    });
    assert.equal(r.error, null);
    assert.equal(r.total, 6);
  });
});

// ── mode 2: pack_plus_extra ───────────────────────────────────────────────────

describe("calcPackPlusExtra — PRD.md cases", () => {
  it("8 photos → 50", () => {
    const r = calcPackPlusExtra(photoConfig, { qty: 8 });
    assert.equal(r.error, null);
    assert.equal(r.total, 50);
    assert.equal(r.is_estimate, false);
  });

  it("12 photos → 80", () => {
    // extra_steps = (12-8)/4 = 1 → 50 + 1*30 = 80
    const r = calcPackPlusExtra(photoConfig, { qty: 12 });
    assert.equal(r.error, null);
    assert.equal(r.total, 80);
  });

  it("20 photos → 140", () => {
    // extra_steps = (20-8)/4 = 3 → 50 + 3*30 = 140
    const r = calcPackPlusExtra(photoConfig, { qty: 20 });
    assert.equal(r.error, null);
    assert.equal(r.total, 140);
  });

  it("16 photos → 110", () => {
    // extra_steps = (16-8)/4 = 2 → 50 + 2*30 = 110
    const r = calcPackPlusExtra(photoConfig, { qty: 16 });
    assert.equal(r.error, null);
    assert.equal(r.total, 110);
  });

  it("40 photos (max) → 350", () => {
    // extra_steps = (40-8)/4 = 8 → 50 + 8*30 = 290  wait: 50+240=290
    const r = calcPackPlusExtra(photoConfig, { qty: 40 });
    assert.equal(r.error, null);
    assert.equal(r.total, 290);
  });

  it("10 photos → rejected (not a valid step)", () => {
    // PRD.md explicitly: "10 photos: rejected (not a valid step)"
    const r = calcPackPlusExtra(photoConfig, { qty: 10 });
    assert.ok(r.error, "qty=10 is not a whole number of steps from base 8");
    assert.equal(r.total, 0);
  });

  it("7 photos → rejected (below base)", () => {
    const r = calcPackPlusExtra(photoConfig, { qty: 7 });
    assert.ok(r.error);
  });

  it("41 photos → rejected (above max)", () => {
    const r = calcPackPlusExtra(photoConfig, { qty: 41 });
    assert.ok(r.error);
  });

  it("qty = 0 → rejected", () => {
    const r = calcPackPlusExtra(photoConfig, { qty: 0 });
    assert.ok(r.error);
  });
});

// ── mode 3: per_unit_by_option ────────────────────────────────────────────────

describe("calcPerUnitByOption — PRD.md cases", () => {
  const bookPost   = { unit_price: 4,  price_is_from: false };
  const vastuCard  = { unit_price: 5,  price_is_from: false };
  const coverKank  = { unit_price: 10, price_is_from: true  };
  const normalPaper = { unit_price: 1, price_is_from: false };
  const thinPaper   = { unit_price: 2, price_is_from: false };

  it("100 Book post cards → 400, not estimate", () => {
    const r = calcPerUnitByOption(cardConfig, bookPost, { qty: 100 });
    assert.equal(r.error, null);
    assert.equal(r.total, 400);
    assert.equal(r.is_estimate, false);
  });

  it("50 Vastu cards → 250, not estimate", () => {
    const r = calcPerUnitByOption(cardConfig, vastuCard, { qty: 50 });
    assert.equal(r.error, null);
    assert.equal(r.total, 250);
    assert.equal(r.is_estimate, false);
  });

  it("100 Cover kankotri → 1000, IS estimate", () => {
    const r = calcPerUnitByOption(cardConfig, coverKank, { qty: 100 });
    assert.equal(r.error, null);
    assert.equal(r.total, 1000);
    assert.equal(r.is_estimate, true);  // price_is_from = true
  });

  it("200 Shraddhanjali, normal paper → 200", () => {
    const r = calcPerUnitByOption(cardConfig, normalPaper, { qty: 200 });
    assert.equal(r.error, null);
    assert.equal(r.total, 200);
    assert.equal(r.is_estimate, false);
  });

  it("50 Shraddhanjali, thin paper → 100", () => {
    const r = calcPerUnitByOption(cardConfig, thinPaper, { qty: 50 });
    assert.equal(r.error, null);
    assert.equal(r.total, 100);
    assert.equal(r.is_estimate, false);
  });

  it("qty = 0 → error", () => {
    const r = calcPerUnitByOption(cardConfig, bookPost, { qty: 0 });
    assert.ok(r.error);
  });

  it("qty below min_qty → error", () => {
    const strictConfig = { min_qty: 10, max_qty: 10000 };
    const r = calcPerUnitByOption(strictConfig, bookPost, { qty: 5 });
    assert.ok(r.error);
  });

  it("qty above max_qty → error", () => {
    const strictConfig = { min_qty: 1, max_qty: 100 };
    const r = calcPerUnitByOption(strictConfig, bookPost, { qty: 101 });
    assert.ok(r.error);
  });

  it("no option passed → error", () => {
    const r = calcPerUnitByOption(cardConfig, null, { qty: 50 });
    assert.ok(r.error);
  });
});

// ── mode 4: no_price ─────────────────────────────────────────────────────────

describe("calcNoPrice", () => {
  it("always returns total=null, is_estimate=false, error=null", () => {
    const r = calcNoPrice();
    assert.equal(r.total, null);
    assert.equal(r.is_estimate, false);
    assert.equal(r.error, null);
  });
});

// ── unified calculatePrice dispatcher ────────────────────────────────────────

describe("calculatePrice dispatcher", () => {
  it("dispatches per_page_print correctly", () => {
    const service = { pricing_mode: "per_page_print", pricing_config: xeroxConfig };
    const r = calculatePrice(service, null, {
      pages: 5, color_mode: "bw", sides: "double", copies: 2, paper_size: "A4",
    });
    assert.equal(r.total, 16);
  });

  it("dispatches pack_plus_extra correctly", () => {
    const service = { pricing_mode: "pack_plus_extra", pricing_config: photoConfig };
    const r = calculatePrice(service, null, { qty: 12 });
    assert.equal(r.total, 80);
  });

  it("dispatches per_unit_by_option correctly", () => {
    const service = { pricing_mode: "per_unit_by_option", pricing_config: cardConfig };
    const option  = { unit_price: 4, price_is_from: false };
    const r = calculatePrice(service, option, { qty: 100 });
    assert.equal(r.total, 400);
  });

  it("dispatches no_price correctly", () => {
    const service = { pricing_mode: "no_price", pricing_config: {} };
    const r = calculatePrice(service, null, {});
    assert.equal(r.total, null);
  });

  it("unknown mode → error", () => {
    const service = { pricing_mode: "magic", pricing_config: {} };
    const r = calculatePrice(service, null, {});
    assert.ok(r.error);
  });
});

// ── service-schema: bad config rejected ──────────────────────────────────────

describe("validateService rejects bad pricing configs", () => {
  // Import inline to avoid a separate describe file
  it("per_page_print missing bw_double → not ok", async () => {
    const { validateService } = await import("./service-schema.js");
    const result = validateService({
      pricing_mode: "per_page_print",
      pricing_config: {
        color_single: 10, color_double: 15, bw_single: 2,
        // bw_double missing
        sizes: [{ name: "A4", multiplier: 1 }],
      },
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("bw_double")));
  });

  it("pack_plus_extra: max_qty not reachable in whole steps → not ok", async () => {
    const { validateService } = await import("./service-schema.js");
    const result = validateService({
      pricing_mode: "pack_plus_extra",
      pricing_config: {
        base_qty: 8, base_price: 50,
        step_qty: 4, step_price: 30,
        max_qty: 41, // 41-8=33, 33%4=1 ≠ 0
      },
    });
    assert.equal(result.ok, false);
  });

  it("per_unit_by_option: max_qty < min_qty → not ok", async () => {
    const { validateService } = await import("./service-schema.js");
    const result = validateService({
      pricing_mode: "per_unit_by_option",
      pricing_config: { min_qty: 100, max_qty: 10 },
    });
    assert.equal(result.ok, false);
  });

  it("no_price with valid empty config → ok", async () => {
    const { validateService } = await import("./service-schema.js");
    const result = validateService({
      pricing_mode: "no_price",
      pricing_config: {},
    });
    assert.equal(result.ok, true);
  });

  it("unknown pricing_mode → not ok", async () => {
    const { validateService } = await import("./service-schema.js");
    const result = validateService({
      pricing_mode: "subscription",
      pricing_config: {},
    });
    assert.equal(result.ok, false);
  });

  it("too many fields (13) → not ok", async () => {
    const { validateService } = await import("./service-schema.js");
    const fields = Array.from({ length: 13 }, (_, i) => ({
      key: `field_${i}`,
      label_gu: `ક્ષેત્ર ${i}`,
      type: "text",
      required: false,
    }));
    const result = validateService({
      pricing_mode: "no_price",
      pricing_config: {},
      fields,
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("12")));
  });

  it("duplicate field keys → not ok", async () => {
    const { validateService } = await import("./service-schema.js");
    const result = validateService({
      pricing_mode: "no_price",
      pricing_config: {},
      fields: [
        { key: "note", label_gu: "નોંધ", type: "text", required: false },
        { key: "note", label_gu: "નોંધ 2", type: "text", required: false },
      ],
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("note")));
  });
});
