/**
 * lib/service-schema.js
 *
 * Validates a service definition: pricing_mode and pricing_config shape.
 * Returns { ok: boolean, errors: string[] }.
 *
 * Called by:
 *   - Phase 7 service builder API before saving a service.
 *   - lib/pricing.js (guards the entry point).
 *
 * Rules come from Architecture.md. The owner cannot write formulas;
 * only the four modes with plain numbers are allowed.
 */

const PRICING_MODES = [
  "per_page_print",
  "pack_plus_extra",
  "per_unit_by_option",
  "no_price",
];

const PAYMENT_MODES = ["upi_or_cash", "none"];

const FIELD_TYPES = ["text", "textarea", "number", "select", "file"];
const FILE_ACCEPTS = ["image", "pdf", "image_pdf"];

// ── helpers ──────────────────────────────────────────────────────────────────

function isPositiveNumber(v) {
  return typeof v === "number" && isFinite(v) && v > 0;
}

function isNonNegativeNumber(v) {
  return typeof v === "number" && isFinite(v) && v >= 0;
}

function isPositiveInteger(v) {
  return Number.isInteger(v) && v > 0;
}

// ── pricing config validators ─────────────────────────────────────────────────

function validatePerPagePrint(config) {
  const errors = [];
  const { color_single, color_double, bw_single, bw_double, sizes } = config;

  if (!isPositiveNumber(color_single)) errors.push("color_single must be a positive number");
  if (!isPositiveNumber(color_double)) errors.push("color_double must be a positive number");
  if (!isPositiveNumber(bw_single))    errors.push("bw_single must be a positive number");
  if (!isPositiveNumber(bw_double))    errors.push("bw_double must be a positive number");

  if (!Array.isArray(sizes) || sizes.length === 0) {
    errors.push("sizes must be a non-empty array");
  } else {
    sizes.forEach((s, i) => {
      if (typeof s.name !== "string" || s.name.trim() === "") {
        errors.push(`sizes[${i}].name must be a non-empty string`);
      }
      if (!isPositiveNumber(s.multiplier)) {
        errors.push(`sizes[${i}].multiplier must be a positive number`);
      }
    });
  }

  return errors;
}

function validatePackPlusExtra(config) {
  const errors = [];
  const { base_qty, base_price, step_qty, step_price, max_qty } = config;

  if (!isPositiveInteger(base_qty))  errors.push("base_qty must be a positive integer");
  if (!isNonNegativeNumber(base_price)) errors.push("base_price must be >= 0");
  if (!isPositiveInteger(step_qty))  errors.push("step_qty must be a positive integer");
  if (!isPositiveNumber(step_price)) errors.push("step_price must be a positive number");
  if (!isPositiveInteger(max_qty))   errors.push("max_qty must be a positive integer");

  if (!errors.length) {
    if (max_qty < base_qty) errors.push("max_qty must be >= base_qty");
    // max_qty must be reachable: (max_qty - base_qty) must be divisible by step_qty
    if ((max_qty - base_qty) % step_qty !== 0) {
      errors.push("max_qty must be reachable from base_qty in whole steps of step_qty");
    }
  }

  return errors;
}

function validatePerUnitByOption(config) {
  const errors = [];
  const { min_qty, max_qty } = config;

  if (!isPositiveInteger(min_qty)) errors.push("min_qty must be a positive integer");
  if (!isPositiveInteger(max_qty)) errors.push("max_qty must be a positive integer");
  if (!errors.length && max_qty < min_qty) {
    errors.push("max_qty must be >= min_qty");
  }

  return errors;
}

function validateNoPrice(config) {
  // config must be an empty object (or at least not carry unknown keys that
  // could be mistaken for formula inputs).
  if (typeof config !== "object" || config === null || Array.isArray(config)) {
    return ["pricing_config for no_price must be an empty object {}"];
  }
  if (Object.keys(config).length > 0) {
    return ["pricing_config for no_price must be an empty object {}"];
  }
  return [];
}

// ── option validator ──────────────────────────────────────────────────────────

/**
 * Validates a single service_option definition.
 * @param {object} option
 * @param {number} index
 * @returns {string[]} errors
 */
function validateOption(option, index) {
  const errors = [];
  const prefix = `options[${index}]`;

  if (typeof option.name_gu !== "string" || option.name_gu.trim() === "") {
    errors.push(`${prefix}.name_gu is required`);
  }
  if (!isPositiveNumber(option.unit_price)) {
    errors.push(`${prefix}.unit_price must be a positive number`);
  }
  if (option.price_is_from !== undefined && typeof option.price_is_from !== "boolean") {
    errors.push(`${prefix}.price_is_from must be a boolean`);
  }
  return errors;
}

// ── field validator ───────────────────────────────────────────────────────────

/**
 * Validates a single service_field definition.
 * @param {object} field
 * @param {number} index
 * @returns {string[]} errors
 */
function validateField(field, index) {
  const errors = [];
  const prefix = `fields[${index}]`;

  if (typeof field.key !== "string" || !/^[a-z_][a-z0-9_]*$/.test(field.key)) {
    errors.push(`${prefix}.key must be a lowercase snake_case string`);
  }
  if (typeof field.label_gu !== "string" || field.label_gu.trim() === "") {
    errors.push(`${prefix}.label_gu is required`);
  }
  if (!FIELD_TYPES.includes(field.type)) {
    errors.push(`${prefix}.type must be one of: ${FIELD_TYPES.join(", ")}`);
  }
  if (typeof field.required !== "boolean") {
    errors.push(`${prefix}.required must be boolean`);
  }

  if (field.type === "select") {
    if (!Array.isArray(field.choices) || field.choices.length === 0) {
      errors.push(`${prefix}: select fields must have at least one choice`);
    }
  }

  if (field.type === "file") {
    if (!FILE_ACCEPTS.includes(field.file_accept)) {
      errors.push(`${prefix}.file_accept must be one of: ${FILE_ACCEPTS.join(", ")}`);
    }
    if (!Number.isInteger(field.file_max) || field.file_max < 1 || field.file_max > 5) {
      errors.push(`${prefix}.file_max must be an integer between 1 and 5`);
    }
  }

  return errors;
}

// ── main export ───────────────────────────────────────────────────────────────

/**
 * Validates a service definition object.
 *
 * @param {object} service
 * @param {string} service.pricing_mode
 * @param {object} service.pricing_config
 * @param {string} [service.payment_mode]
 * @param {number} [service.file_keep_hours]
 * @param {object[]} [service.fields]  — optional array of field definitions
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateService(service) {
  const errors = [];

  // pricing_mode
  if (!PRICING_MODES.includes(service.pricing_mode)) {
    errors.push(
      `pricing_mode must be one of: ${PRICING_MODES.join(", ")}`
    );
    // Can't validate config without a valid mode.
    return { ok: false, errors };
  }

  // pricing_config must be a plain object
  if (
    typeof service.pricing_config !== "object" ||
    service.pricing_config === null ||
    Array.isArray(service.pricing_config)
  ) {
    errors.push("pricing_config must be a plain object");
    return { ok: false, errors };
  }

  // validate config shape by mode
  const configErrors = {
    per_page_print:    validatePerPagePrint,
    pack_plus_extra:   validatePackPlusExtra,
    per_unit_by_option: validatePerUnitByOption,
    no_price:          validateNoPrice,
  }[service.pricing_mode](service.pricing_config);

  errors.push(...configErrors);

  // payment_mode (optional here — required in DB)
  if (service.payment_mode !== undefined) {
    if (!PAYMENT_MODES.includes(service.payment_mode)) {
      errors.push(`payment_mode must be one of: ${PAYMENT_MODES.join(", ")}`);
    }
  }

  // file_keep_hours
  if (service.file_keep_hours !== undefined) {
    if (!isPositiveInteger(service.file_keep_hours)) {
      errors.push("file_keep_hours must be a positive integer");
    }
  }

  // fields (optional — only validated if provided)
  if (Array.isArray(service.fields)) {
    if (service.fields.length > 12) {
      errors.push("A service may have at most 12 fields");
    }
    service.fields.forEach((f, i) => {
      errors.push(...validateField(f, i));
    });

    // unique keys
    const keys = service.fields.map((f) => f.key);
    const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
    if (dupes.length) {
      errors.push(`Duplicate field keys: ${[...new Set(dupes)].join(", ")}`);
    }
  }

  // name_gu & slug (optional for pure pricing validation, checked when provided)
  if (service.name_gu !== undefined) {
    if (typeof service.name_gu !== "string" || service.name_gu.trim() === "") {
      errors.push("name_gu is required");
    }
  }
  if (service.slug !== undefined) {
    if (typeof service.slug !== "string" || !/^[a-z0-9-]+$/.test(service.slug)) {
      errors.push("slug must be lowercase alphanumeric characters and hyphens");
    }
  }

  // options (validated if mode is per_unit_by_option and options array is provided)
  if (service.pricing_mode === "per_unit_by_option" && Array.isArray(service.options)) {
    if (service.options.length === 0) {
      errors.push("per_unit_by_option requires at least one option");
    } else {
      service.options.forEach((opt, i) => {
        errors.push(...validateOption(opt, i));
      });
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Validates a category definition object.
 * @param {object} category
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateCategory(category) {
  const errors = [];
  if (!category || typeof category !== "object") {
    return { ok: false, errors: ["Category payload must be an object"] };
  }
  if (typeof category.name_gu !== "string" || category.name_gu.trim() === "") {
    errors.push("name_gu is required");
  }
  if (typeof category.slug !== "string" || !/^[a-z0-9-]+$/.test(category.slug)) {
    errors.push("slug must be lowercase alphanumeric characters and hyphens");
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Validates shop settings payload.
 * @param {object} settings
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateSettings(settings) {
  const errors = [];
  if (!settings || typeof settings !== "object") {
    return { ok: false, errors: ["Settings payload must be an object"] };
  }
  if (typeof settings.shop_name_gu !== "string" || settings.shop_name_gu.trim() === "") {
    errors.push("shop_name_gu is required");
  }
  if (settings.phone) {
    const digits = String(settings.phone).replace(/\D/g, "");
    if (digits.length !== 10) {
      errors.push("phone must be a valid 10-digit number");
    }
  }
  if (settings.other_works !== undefined && !Array.isArray(settings.other_works)) {
    errors.push("other_works must be an array");
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Validates only the pricing_config for a given mode.
 * Useful for quick checks inside pricing.js.
 *
 * @param {string} mode
 * @param {object} config
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validatePricingConfig(mode, config) {
  return validateService({ pricing_mode: mode, pricing_config: config });
}
