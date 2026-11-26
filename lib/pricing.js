/**
 * lib/pricing.js
 *
 * All four pricing modes as pure functions. No side-effects, no DB calls.
 * The server always calls these to rebuild the price — it never trusts a
 * price that comes from the browser.
 *
 * Every function returns:
 *   { total: number, is_estimate: boolean, error: string|null }
 *
 * "total" is always a plain JS number (not a string). Money is handled as
 * numeric(12,2) in the DB; callers must round to 2 decimal places before
 * storing. Use roundMoney() from this file.
 *
 * Formulas are from PRD.md — do not change them without asking.
 */

import { validatePricingConfig } from "./service-schema.js";

// ── utility ───────────────────────────────────────────────────────────────────

/**
 * Rounds a number to 2 decimal places (banker's rounding is not needed here;
 * all our prices are whole rupees or clean decimals).
 * @param {number} n
 * @returns {number}
 */
export function roundMoney(n) {
  return Math.round(n * 100) / 100;
}

// ── mode 1: per_page_print ────────────────────────────────────────────────────

/**
 * Xerox pricing.
 *
 * Formula from PRD.md:
 *   pairs   = floor(pages / 2)
 *   leftover = pages % 2
 *   double:  cost = pairs * double_rate + leftover * single_rate
 *   single:  cost = pages * single_rate
 *   total   = cost * copies * paper_multiplier
 *
 * @param {object} config  — pricing_config from the services table
 * @param {object} opts
 * @param {number}  opts.pages       — total page count (>= 1)
 * @param {"color"|"bw"} opts.color_mode
 * @param {"single"|"double"} opts.sides
 * @param {number}  opts.copies      — >= 1
 * @param {string}  opts.paper_size  — must match a name in config.sizes
 * @returns {{ total: number, is_estimate: boolean, error: string|null }}
 */
export function calcPerPagePrint(config, opts) {
  const { ok, errors } = validatePricingConfig("per_page_print", config);
  if (!ok) return { total: 0, is_estimate: false, error: errors[0] };

  const { pages, color_mode, sides, copies, paper_size } = opts;

  if (!Number.isInteger(pages) || pages < 1) {
    return { total: 0, is_estimate: false, error: "pages must be a positive integer" };
  }
  if (!Number.isInteger(copies) || copies < 1) {
    return { total: 0, is_estimate: false, error: "copies must be a positive integer" };
  }
  if (!["color", "bw"].includes(color_mode)) {
    return { total: 0, is_estimate: false, error: "color_mode must be 'color' or 'bw'" };
  }
  if (!["single", "double"].includes(sides)) {
    return { total: 0, is_estimate: false, error: "sides must be 'single' or 'double'" };
  }

  const sizeEntry = config.sizes.find((s) => s.name === paper_size);
  if (!sizeEntry) {
    return {
      total: 0,
      is_estimate: false,
      error: `Unknown paper size: ${paper_size}`,
    };
  }

  const single_rate = color_mode === "color" ? config.color_single : config.bw_single;
  const double_rate = color_mode === "color" ? config.color_double : config.bw_double;
  const multiplier  = sizeEntry.multiplier;

  let cost;
  if (sides === "double") {
    const pairs    = Math.floor(pages / 2);
    const leftover = pages % 2;
    cost = pairs * double_rate + leftover * single_rate;
  } else {
    cost = pages * single_rate;
  }

  const total = roundMoney(cost * copies * multiplier);
  return { total, is_estimate: false, error: null };
}

// ── mode 2: pack_plus_extra ───────────────────────────────────────────────────

/**
 * Passport photo pricing.
 *
 * Formula from PRD.md:
 *   extra_steps = (qty - base_qty) / step_qty   (must be a whole number, qty >= base_qty)
 *   total       = base_price + extra_steps * step_price
 *
 * Rejects qty < base_qty or non-whole-number steps.
 *
 * @param {object} config  — pricing_config from the services table
 * @param {object} opts
 * @param {number}  opts.qty  — number of photos requested
 * @returns {{ total: number, is_estimate: boolean, error: string|null }}
 */
export function calcPackPlusExtra(config, opts) {
  const { ok, errors } = validatePricingConfig("pack_plus_extra", config);
  if (!ok) return { total: 0, is_estimate: false, error: errors[0] };

  const { qty } = opts;
  const { base_qty, base_price, step_qty, step_price, max_qty } = config;

  if (!Number.isInteger(qty) || qty < 1) {
    return { total: 0, is_estimate: false, error: "qty must be a positive integer" };
  }
  if (qty < base_qty) {
    return {
      total: 0,
      is_estimate: false,
      error: `Minimum quantity is ${base_qty}`,
    };
  }
  if (qty > max_qty) {
    return {
      total: 0,
      is_estimate: false,
      error: `Maximum quantity is ${max_qty}`,
    };
  }

  const diff = qty - base_qty;
  if (diff % step_qty !== 0) {
    return {
      total: 0,
      is_estimate: false,
      error: `Quantity must be ${base_qty} or ${base_qty} plus a multiple of ${step_qty}`,
    };
  }

  const extra_steps = diff / step_qty;
  const total = roundMoney(base_price + extra_steps * step_price);
  return { total, is_estimate: false, error: null };
}

// ── mode 3: per_unit_by_option ────────────────────────────────────────────────

/**
 * Cards-by-size pricing (wedding invitation, Shraddhanjali card).
 *
 * Formula from PRD.md:
 *   total = qty * unit_price
 *   if option.price_is_from: show as estimate "from Rs X"
 *
 * @param {object} config  — pricing_config from the services table
 * @param {object} option  — the chosen service_option row
 * @param {number} option.unit_price
 * @param {boolean} option.price_is_from
 * @param {object} opts
 * @param {number}  opts.qty
 * @returns {{ total: number, is_estimate: boolean, error: string|null }}
 */
export function calcPerUnitByOption(config, option, opts) {
  const { ok, errors } = validatePricingConfig("per_unit_by_option", config);
  if (!ok) return { total: 0, is_estimate: false, error: errors[0] };

  if (!option || typeof option.unit_price !== "number") {
    return { total: 0, is_estimate: false, error: "A valid option must be selected" };
  }

  const { qty } = opts;
  const { min_qty, max_qty } = config;

  if (!Number.isInteger(qty) || qty < 1) {
    return { total: 0, is_estimate: false, error: "qty must be a positive integer" };
  }
  if (qty < min_qty) {
    return {
      total: 0,
      is_estimate: false,
      error: `Minimum quantity is ${min_qty}`,
    };
  }
  if (qty > max_qty) {
    return {
      total: 0,
      is_estimate: false,
      error: `Maximum quantity is ${max_qty}`,
    };
  }

  const total = roundMoney(qty * option.unit_price);
  return { total, is_estimate: Boolean(option.price_is_from), error: null };
}

// ── mode 4: no_price ─────────────────────────────────────────────────────────

/**
 * No-price mode (Banner, Visiting card, Pamphlet, Contact).
 * Nothing is calculated. The request goes straight to the owner.
 *
 * @returns {{ total: null, is_estimate: false, error: null }}
 */
export function calcNoPrice() {
  return { total: null, is_estimate: false, error: null };
}

// ── unified entry point ───────────────────────────────────────────────────────

/**
 * Calculates the price for any service, dispatching to the right mode.
 * The server uses this — never accept a price from the browser.
 *
 * @param {object} service   — full service row (pricing_mode, pricing_config)
 * @param {object} [option]  — service_option row for per_unit_by_option
 * @param {object} opts      — mode-specific options (see per-mode functions)
 * @returns {{ total: number|null, is_estimate: boolean, error: string|null }}
 */
export function calculatePrice(service, option, opts = {}) {
  switch (service.pricing_mode) {
    case "per_page_print":
      return calcPerPagePrint(service.pricing_config, opts);
    case "pack_plus_extra":
      return calcPackPlusExtra(service.pricing_config, opts);
    case "per_unit_by_option":
      return calcPerUnitByOption(service.pricing_config, option, opts);
    case "no_price":
      return calcNoPrice();
    default:
      return {
        total: 0,
        is_estimate: false,
        error: `Unknown pricing mode: ${service.pricing_mode}`,
      };
  }
}
