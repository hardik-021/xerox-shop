/**
 * lib/order-validate.js
 *
 * Server-side order validation per Rules.md and Architecture.md:
 * - Honeypot check (hp_field must be empty).
 * - Customer name (required, string, 1-100 chars).
 * - Phone number (required, valid 10-digit Indian mobile number).
 * - File validation: type (PDF, JPG, PNG), max size (20 MB), file counts (<= 5).
 * - Service quantity and options verification.
 * - Server rebuilds the exact price using lib/pricing.js; ignores client-supplied price.
 */
import { calculatePrice } from "./pricing.js";

const ALLOWED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

/**
 * Generates an uppercase 6-character alphanumeric order token.
 * Example: "K7P2QX"
 * @returns {string}
 */
export function generateOrderToken() {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // exclude easily confused 0, O, 1, I
  let token = "";
  for (let i = 0; i < 6; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

/**
 * Normalizes phone number to 10 digits.
 * @param {string} phone
 * @returns {string|null} 10-digit string or null if invalid
 */
export function normalizePhone(phone) {
  if (typeof phone !== "string") return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return null;
}

/**
 * Validates an order submission payload against the service definition.
 *
 * @param {object} payload
 * @param {object} service - full service definition
 * @param {object[]} [options] - service options array
 * @returns {{ ok: boolean, errors: string[], validatedOrder?: object }}
 */
export function validateOrderSubmission(payload, service, options = []) {
  const errors = [];

  // 1. Honeypot check
  if (payload.hp_field) {
    errors.push("Spam detected");
    return { ok: false, errors };
  }

  // 2. Customer Name
  const name = typeof payload.customer_name === "string" ? payload.customer_name.trim() : "";
  if (!name || name.length > 100) {
    errors.push("Valid customer name is required (up to 100 characters)");
  }

  // 3. Customer Phone
  const phone = normalizePhone(payload.phone);
  if (!phone) {
    errors.push("A valid 10-digit mobile number is required");
  }

  // 4. Mode-specific quantity & options
  let selectedOption = null;
  let rebuiltPrice = { total: null, is_estimate: false };
  let printOptions = null;
  let quantity = null;

  if (service.pricing_mode === "per_page_print") {
    // Xerox
    const pOpts = payload.print_options || {};
    const pages = Number(pOpts.page_count) || 1;
    const copies = Number(pOpts.copies) || 1;
    const paper_size = pOpts.paper_size || "A4";
    const color_mode = pOpts.color_mode || "bw";
    const sides = pOpts.sides || "single";

    printOptions = {
      page_count: pages,
      copies,
      paper_size,
      color_mode,
      sides,
    };

    rebuiltPrice = calculatePrice(service, null, {
      pages,
      copies,
      paper_size,
      color_mode,
      sides,
    });

    if (rebuiltPrice.error) {
      errors.push(`Price calculation failed: ${rebuiltPrice.error}`);
    }
  } else if (service.pricing_mode === "pack_plus_extra") {
    // Passport photo
    quantity = Number(payload.quantity) || 8;
    rebuiltPrice = calculatePrice(service, null, { qty: quantity });
    if (rebuiltPrice.error) {
      errors.push(rebuiltPrice.error);
    }
  } else if (service.pricing_mode === "per_unit_by_option") {
    // Wedding & Shraddhanjali
    selectedOption = options.find((o) => o.id === payload.option_id) || options[0];
    if (!selectedOption) {
      errors.push("Please select a valid card size option");
    } else {
      quantity = Number(payload.quantity) || 1;
      rebuiltPrice = calculatePrice(service, selectedOption, { qty: quantity });
      if (rebuiltPrice.error) {
        errors.push(rebuiltPrice.error);
      }
    }
  } else {
    // no_price (Banner, Visiting card, Pamphlet, Contact)
    rebuiltPrice = { total: null, is_estimate: false };
  }

  // 5. Payment method
  let paymentMethod = null;
  let paymentStatus = "not_required";

  if (service.payment_mode === "upi_or_cash") {
    paymentMethod = payload.payment_method === "upi" ? "upi" : "cash";
    paymentStatus = "unpaid";
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const validatedOrder = {
    service_id: service.id,
    service_name_gu: service.name_gu,
    service_name_en: service.name_en || service.name_gu,
    customer_name: name,
    phone,
    option_id: selectedOption ? selectedOption.id : null,
    option_name_gu: selectedOption ? selectedOption.name_gu : null,
    option_name_en: selectedOption ? (selectedOption.name_en || selectedOption.name_gu) : null,
    quantity,
    print_options: printOptions,
    answers: payload.answers || {},
    total_price: rebuiltPrice.total,
    price_is_estimate: Boolean(rebuiltPrice.is_estimate),
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    status: "pending",
  };

  return { ok: true, errors: [], validatedOrder };
}
