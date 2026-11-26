/**
 * lib/phase7.test.js
 *
 * Tests for Phase 7 service builder and settings schema validation.
 * Uses Node's built-in test runner.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateService,
  validatePricingConfig,
  validateCategory,
  validateSettings,
} from "./service-schema.js";

describe("Phase 7: validateService schema checks", () => {
  it("accepts a valid no_price service with custom fields", () => {
    const srv = {
      name_gu: "ફ્લેક્સ બોર્ડ",
      name_en: "Flex Board",
      slug: "flex-board",
      pricing_mode: "no_price",
      pricing_config: {},
      payment_mode: "none",
      file_keep_hours: 48,
      fields: [
        {
          key: "size_spec",
          label_gu: "સાઈઝ વિગત",
          label_en: "Size spec",
          type: "text",
          required: true,
        },
        {
          key: "sample_design",
          label_gu: "સેમ્પલ ડિઝાઇન",
          label_en: "Sample design",
          type: "file",
          required: false,
          file_accept: "image_pdf",
          file_max: 3,
        },
      ],
    };

    const res = validateService(srv);
    assert.equal(res.ok, true, `Expected ok but got errors: ${res.errors.join(", ")}`);
    assert.equal(res.errors.length, 0);
  });

  it("rejects empty name_gu or invalid slug", () => {
    const srv = {
      name_gu: "",
      slug: "Invalid Slug!",
      pricing_mode: "no_price",
      pricing_config: {},
    };
    const res = validateService(srv);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("name_gu is required")));
    assert.ok(res.errors.some((e) => e.includes("slug must be lowercase")));
  });

  it("rejects formulas or unknown keys in no_price pricing_config", () => {
    const srv1 = {
      pricing_mode: "no_price",
      pricing_config: "width * height * 10", // formula string
    };
    const res1 = validateService(srv1);
    assert.equal(res1.ok, false);
    assert.ok(res1.errors.some((e) => e.includes("pricing_config must be a plain object")));

    const srv2 = {
      pricing_mode: "no_price",
      pricing_config: { formula: "width * 10" },
    };
    const res2 = validateService(srv2);
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some((e) => e.includes("pricing_config for no_price must be an empty object")));
  });

  it("validates per_unit_by_option requires valid options", () => {
    const badSrv = {
      name_gu: "લગ્ન કંકોત્રી",
      slug: "wedding-card",
      pricing_mode: "per_unit_by_option",
      pricing_config: { min_qty: 1, max_qty: 5000 },
      options: [],
    };
    const res1 = validateService(badSrv);
    assert.equal(res1.ok, false);
    assert.ok(res1.errors.some((e) => e.includes("at least one option")));

    const goodSrv = {
      ...badSrv,
      options: [
        {
          name_gu: "બુક પોસ્ટ",
          name_en: "Book Post",
          unit_price: 4,
          price_is_from: false,
        },
        {
          name_gu: "કવર કંકોત્રી",
          name_en: "Cover Kankotri",
          unit_price: 10,
          price_is_from: true,
        },
      ],
    };
    const res2 = validateService(goodSrv);
    assert.equal(res2.ok, true, `Expected valid options: ${res2.errors.join(", ")}`);
  });

  it("enforces max 12 fields limit and duplicate key checks", () => {
    const fields = Array.from({ length: 13 }, (_, i) => ({
      key: `field_${i}`,
      label_gu: `લેબલ ${i}`,
      type: "text",
      required: false,
    }));

    const res1 = validateService({
      pricing_mode: "no_price",
      pricing_config: {},
      fields,
    });
    assert.equal(res1.ok, false);
    assert.ok(res1.errors.some((e) => e.includes("at most 12 fields")));

    const dupeFields = [
      { key: "notes", label_gu: "નોંધ ૧", type: "text", required: false },
      { key: "notes", label_gu: "નોંધ ૨", type: "text", required: false },
    ];
    const res2 = validateService({
      pricing_mode: "no_price",
      pricing_config: {},
      fields: dupeFields,
    });
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some((e) => e.includes("Duplicate field keys")));
  });

  it("validates file field parameters (file_accept and file_max 1..5)", () => {
    const res = validateService({
      pricing_mode: "no_price",
      pricing_config: {},
      fields: [
        {
          key: "bad_file",
          label_gu: "ફાઇલ",
          type: "file",
          required: true,
          file_accept: "exe", // invalid
          file_max: 10, // invalid, max is 5
        },
      ],
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("file_accept must be one of")));
    assert.ok(res.errors.some((e) => e.includes("file_max must be an integer between 1 and 5")));
  });
});

describe("Phase 7: validateCategory checks", () => {
  it("accepts valid category", () => {
    const cat = {
      name_gu: "બેનર અને બોર્ડ",
      name_en: "Banners & Boards",
      slug: "banners-boards",
    };
    const res = validateCategory(cat);
    assert.equal(res.ok, true);
  });

  it("rejects category missing name_gu or bad slug", () => {
    const cat = {
      name_gu: "",
      slug: "Bad_Slug!",
    };
    const res = validateCategory(cat);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("name_gu is required")));
    assert.ok(res.errors.some((e) => e.includes("slug must be lowercase")));
  });
});

describe("Phase 7: validateSettings checks", () => {
  it("accepts valid shop settings", () => {
    const s = {
      shop_name_gu: "ચામુંડા કોમ્પ્યુટર",
      shop_name_en: "Chamunda Computer",
      phone: "9998481954",
      upi_id: "chamunda@okaxis",
      other_works: [
        { gu: "બિલ બુક", en: "Bill books" },
        { gu: "લેટરપેડ", en: "Letterpads" },
      ],
    };
    const res = validateSettings(s);
    assert.equal(res.ok, true);
  });

  it("rejects missing shop_name_gu or invalid phone", () => {
    const s = {
      shop_name_gu: "",
      phone: "12345", // not 10 digits
    };
    const res = validateSettings(s);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes("shop_name_gu is required")));
    assert.ok(res.errors.some((e) => e.includes("phone must be a valid 10-digit number")));
  });
});
