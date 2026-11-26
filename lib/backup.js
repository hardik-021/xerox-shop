/**
 * lib/backup.js
 *
 * Database Backup and Sales CSV Export helpers per Architecture.md:
 * - Full JSON snapshot of all tables except file blobs.
 * - Catalog (services, categories, options, fields) is fully included so it can be restored.
 * - Sales CSV generation for accounting and offline records.
 */

/**
 * Formats full system backup JSON.
 * @param {object} params
 * @param {object[]} params.services
 * @param {object[]} params.categories
 * @param {object[]} params.options
 * @param {object[]} params.fields
 * @param {object} params.settings
 * @param {object[]} params.orders
 * @param {object[]} [params.backupLogs]
 * @returns {object}
 */
export function formatBackupJson({
  services = [],
  categories = [],
  options = [],
  fields = [],
  settings = {},
  orders = [],
  backupLogs = [],
}) {
  return {
    version: "1.0",
    generated_at: new Date().toISOString(),
    shop: {
      name_gu: settings.shop_name_gu || "ચામુંડા કોમ્પ્યુટર",
      name_en: settings.shop_name_en || "Chamunda Computer",
      phone: settings.phone || "",
    },
    catalog: {
      categories: categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name_gu: c.name_gu,
        name_en: c.name_en,
        description_gu: c.description_gu,
        description_en: c.description_en,
        sort_order: c.sort_order,
        active: c.active,
      })),
      services: services.map((s) => ({
        id: s.id,
        category_id: s.category_id,
        slug: s.slug,
        name_gu: s.name_gu,
        name_en: s.name_en,
        description_gu: s.description_gu,
        description_en: s.description_en,
        pricing_mode: s.pricing_mode,
        pricing_config: s.pricing_config,
        payment_mode: s.payment_mode,
        file_keep_hours: s.file_keep_hours,
        success_message_gu: s.success_message_gu,
        success_message_en: s.success_message_en,
        sort_order: s.sort_order,
        active: s.active,
      })),
      options: options.map((opt) => ({
        id: opt.id,
        service_id: opt.service_id,
        name_gu: opt.name_gu,
        name_en: opt.name_en,
        image_path: opt.image_path,
        unit_price: opt.unit_price,
        price_is_from: opt.price_is_from,
        sort_order: opt.sort_order,
        active: opt.active,
      })),
      fields: fields.map((f) => ({
        id: f.id,
        service_id: f.service_id,
        key: f.key,
        label_gu: f.label_gu,
        label_en: f.label_en,
        type: f.type,
        required: f.required,
        choices: f.choices,
        file_accept: f.file_accept,
        file_max: f.file_max,
        sort_order: f.sort_order,
      })),
    },
    settings,
    orders: orders.map((o) => ({
      id: o.id,
      token: o.token,
      service_id: o.service_id,
      service_name_gu: o.service_name_gu,
      service_name_en: o.service_name_en,
      customer_name: o.customer_name,
      phone: o.phone,
      option_id: o.option_id,
      option_name_gu: o.option_name_gu,
      option_name_en: o.option_name_en,
      quantity: o.quantity,
      print_options: o.print_options,
      answers: o.answers,
      total_price: o.total_price,
      price_is_estimate: o.price_is_estimate,
      payment_method: o.payment_method,
      payment_status: o.payment_status,
      paid_at: o.paid_at,
      utr: o.utr,
      status: o.status,
      created_at: o.created_at,
      completed_at: o.completed_at,
    })),
    backup_logs: backupLogs,
  };
}

/**
 * Escapes a cell value for standard CSV (RFC 4180).
 * @param {any} value
 * @returns {string}
 */
function escapeCsv(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates sales CSV content from orders.
 * @param {object[]} orders
 * @returns {string}
 */
export function generateSalesCsv(orders = []) {
  const headers = [
    "Token",
    "Date",
    "Customer Name",
    "Phone",
    "Service",
    "Option",
    "Quantity",
    "Total Price (INR)",
    "Price Estimate",
    "Payment Method",
    "Payment Status",
    "Paid Date",
    "Order Status",
    "UTR",
  ];

  const rows = orders.map((o) => [
    escapeCsv(o.token || ""),
    escapeCsv(o.created_at ? new Date(o.created_at).toISOString().split("T")[0] : ""),
    escapeCsv(o.customer_name || ""),
    escapeCsv(o.phone || ""),
    escapeCsv(o.service_name_gu || o.service_name_en || ""),
    escapeCsv(o.option_name_gu || o.option_name_en || ""),
    escapeCsv(o.quantity ?? ""),
    escapeCsv(o.total_price ?? ""),
    escapeCsv(o.price_is_estimate ? "Yes" : "No"),
    escapeCsv(o.payment_method || ""),
    escapeCsv(o.payment_status || ""),
    escapeCsv(o.paid_at ? new Date(o.paid_at).toISOString() : ""),
    escapeCsv(o.status || ""),
    escapeCsv(o.utr || ""),
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}
