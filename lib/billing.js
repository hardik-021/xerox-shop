/**
 * lib/billing.js
 *
 * Core billing logic per Architecture.md and reference Print_Shop_Billing_Desk.html:
 * - Pure functions with zero side effects.
 * - Units base arithmetic:
 *     pc: base 1, label 'pcs', rateUnit 'per pc'
 *     c100: base 100, label 'pcs', rateUnit 'per 100'
 *     book: base 1, label 'books', rateUnit 'per book'
 *     sqft: base 1, label 'sq ft', rateUnit 'per sq ft'
 * - Money rounding to 2 decimal places.
 * - Subtotal, discount, total, paid, and balance calculations.
 */

export const UNITS = {
  pc: { base: 1, qKey: "pcs", rKey: "perPc" },
  c100: { base: 100, qKey: "pcs", rKey: "per100" },
  book: { base: 1, qKey: "books", rKey: "perBook" },
  sqft: { base: 1, qKey: "sqft", rKey: "perSqft" },
};

export const JOB_STATUSES = [
  "received",
  "designing",
  "printing",
  "ready",
  "delivered",
];

export const PAYMENT_MODES = ["cash", "upi", "bank"];

export const DEFAULT_PRODUCTS = [
  { id: "chandla", slug: "chandla", gu: "ચાંદલા કાર્ડ", en: "Chandla Card", unit: "c100", rate: 350, qty: 100 },
  { id: "vastu", slug: "vastu", gu: "વાસ્તુ કાર્ડ", en: "Vastu Card", unit: "c100", rate: 400, qty: 100 },
  { id: "shraddhanjali", slug: "shraddhanjali", gu: "શ્રદ્ધાંજલિ કાર્ડ", en: "Shraddhanjali Card", unit: "c100", rate: 300, qty: 100 },
  { id: "visiting", slug: "visiting", gu: "વિઝિટિંગ કાર્ડ", en: "Visiting Card", unit: "c100", rate: 250, qty: 100 },
  { id: "billbook", slug: "billbook", gu: "બિલ બુક", en: "Bill Book", unit: "book", rate: 120, qty: 5 },
  { id: "letterpad", slug: "letterpad", gu: "લેટરપેડ", en: "Letterpad", unit: "c100", rate: 900, qty: 100 },
  { id: "banner", slug: "banner", gu: "બેનર", en: "Banner", unit: "sqft", rate: 18, qty: 12 },
  { id: "poster", slug: "poster", gu: "પોસ્ટર", en: "Poster", unit: "pc", rate: 40, qty: 10 },
  { id: "pamphlet", slug: "pamphlet", gu: "પેમ્પલેટ", en: "Pamphlet", unit: "c100", rate: 150, qty: 500 },
  { id: "sticker", slug: "sticker", gu: "સ્ટીકર", en: "Sticker", unit: "c100", rate: 200, qty: 200 },
];

/**
 * Rounds a number to two decimal places.
 * @param {number} n
 * @returns {number}
 */
export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/**
 * Parses numeric value from input string or number.
 * @param {any} v
 * @returns {number}
 */
export function parseNum(v) {
  if (typeof v === "number") return isFinite(v) ? v : 0;
  if (!v) return 0;
  const n = parseFloat(String(v).replace(/,/g, ""));
  return isFinite(n) ? n : 0;
}

/**
 * Calculates line amount for a given quantity, rate, and unit key.
 * Formula: (qty * rate) / unit.base
 * Example: 500 pamphlets @ 150 per 100 -> (500 * 150) / 100 = 750
 *
 * @param {number|string} qty
 * @param {number|string} rate
 * @param {string} [unit='pc']
 * @returns {number}
 */
export function calcLineAmount(qty, rate, unit = "pc") {
  const q = parseNum(qty);
  const r = parseNum(rate);
  const u = UNITS[unit] || UNITS.pc;
  if (q <= 0 || r <= 0) return 0;
  return round2((q * r) / u.base);
}

/**
 * Calculates bill totals: subtotal, discount, total, paid, and balance.
 * - Discount is capped at subtotal (cannot produce negative total).
 * - Paid is capped at total.
 * - Balance = total - paid.
 *
 * @param {object[]} items - array of line items with { qty, rate, unit }
 * @param {number|string} [discount=0]
 * @param {number|string|object[]} [payments=0] - number, or array of { amount, amt }
 * @returns {{ subtotal: number, discount: number, total: number, paid: number, balance: number }}
 */
export function calcBillTotals(items = [], discount = 0, payments = 0) {
  const subtotal = round2(
    (Array.isArray(items) ? items : []).reduce((acc, l) => {
      return acc + calcLineAmount(l.qty, l.rate, l.unit);
    }, 0)
  );

  const parsedDisc = Math.max(parseNum(discount), 0);
  const finalDiscount = round2(Math.min(parsedDisc, subtotal));
  const total = round2(subtotal - finalDiscount);

  let totalPaid = 0;
  if (Array.isArray(payments)) {
    totalPaid = round2(
      payments.reduce((acc, p) => acc + Math.max(parseNum(p.amount ?? p.amt), 0), 0)
    );
  } else {
    totalPaid = round2(Math.max(parseNum(payments), 0));
  }

  const finalPaid = round2(Math.min(totalPaid, total));
  const balance = round2(total - finalPaid);

  return {
    subtotal,
    discount: finalDiscount,
    total,
    paid: finalPaid,
    balance,
  };
}

/**
 * Validates a bill payload before saving.
 * @param {object} bill
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateBill(bill) {
  const errors = [];
  if (!bill || typeof bill !== "object") {
    return { ok: false, errors: ["Invalid bill payload"] };
  }

  // Customer name
  if (typeof bill.customer_name !== "string" || !bill.customer_name.trim()) {
    errors.push("Customer name is required");
  }

  // Items
  if (!Array.isArray(bill.items) || bill.items.length === 0) {
    errors.push("Bill must contain at least one item");
  } else {
    const validItems = bill.items.filter(
      (item) => parseNum(item.qty) > 0 && parseNum(item.rate) > 0
    );
    if (validItems.length === 0) {
      errors.push("Add at least one item with valid quantity and rate");
    }
  }

  // Status
  if (bill.status && !JOB_STATUSES.includes(bill.status)) {
    errors.push(`Status must be one of: ${JOB_STATUSES.join(", ")}`);
  }

  // Payment mode
  if (bill.payment_mode && !PAYMENT_MODES.includes(bill.payment_mode)) {
    errors.push(`Payment mode must be one of: ${PAYMENT_MODES.join(", ")}`);
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Formats a numeric bill number into a 4-digit padded string (e.g. 1 -> "#0001").
 * @param {number|string} no
 * @returns {string}
 */
export function formatBillNo(no) {
  if (no == null || no === "" || isNaN(Number(no))) return "—";
  const numVal = parseInt(String(no), 10);
  if (numVal <= 0) return "—";
  return `#${String(numVal).padStart(4, "0")}`;
}

/**
 * Calculates updated paid and balance amounts when a new payment is recorded.
 * Caps total paid at bill total, balance cannot be negative.
 *
 * @param {number|string} currentPaid
 * @param {number|string} total
 * @param {number|string} newPaymentAmount
 * @returns {{ paid: number, balance: number, added: number }}
 */
export function recordBillPayment(currentPaid, total, newPaymentAmount) {
  const cPaid = Math.max(parseNum(currentPaid), 0);
  const tot = Math.max(parseNum(total), 0);
  const add = Math.max(parseNum(newPaymentAmount), 0);

  const updatedPaid = round2(Math.min(cPaid + add, tot));
  const updatedBalance = round2(Math.max(tot - updatedPaid, 0));
  const actuallyAdded = round2(updatedPaid - cPaid);

  return {
    paid: updatedPaid,
    balance: updatedBalance,
    added: actuallyAdded,
  };
}

/**
 * Pure filter function for bills list.
 *
 * @param {object[]} bills
 * @param {{ query?: string, status?: string, paymentStatus?: string }} filters
 * @returns {object[]}
 */
export function filterBills(bills = [], filters = {}) {
  if (!Array.isArray(bills)) return [];
  const { query = "", status = "all", paymentStatus = "all" } = filters;
  const q = String(query).trim().toLowerCase();

  return bills.filter((b) => {
    // 1. Status filter
    if (status && status !== "all" && b.status !== status) {
      return false;
    }

    // 2. Payment filter
    const bal = parseNum(b.balance_amount ?? b.balance);
    if (paymentStatus === "due" && bal <= 0) {
      return false;
    }
    if (paymentStatus === "paid" && bal > 0) {
      return false;
    }

    // 3. Search query filter (customer name, phone, bill_no)
    if (q) {
      const name = String(b.customer_name || b.customer || "").toLowerCase();
      const phone = String(b.phone || "").toLowerCase();
      const bNo = String(b.bill_no || b.no || "").toLowerCase();
      const formattedNo = formatBillNo(b.bill_no || b.no).toLowerCase();

      const matches =
        name.includes(q) ||
        phone.includes(q) ||
        bNo.includes(q) ||
        formattedNo.includes(q);

      if (!matches) return false;
    }

    return true;
  });
}

/**
 * Aggregates combined sales from online paid orders and counter bill payments.
 * Per Architecture.md:
 * - Online earnings: orders where payment_status = 'paid', grouped by paid_at.
 * - Counter earnings: bill_payments, grouped by paid_at.
 * - Unpaid bill balances are calculated and shown separately.
 *
 * @param {object[]} orders - online orders
 * @param {object[]} billPayments - bill payment records
 * @param {object[]} bills - bills
 * @param {{ mode?: 'daily' | 'monthly', year?: number, month?: string|number }} options
 * @returns {{
 *   mode: 'daily' | 'monthly',
 *   prefix: string,
 *   points: object[],
 *   totals: { online: number, counter: number, combined: number, unpaidBalance: number },
 *   byMode: { cash: number, upi: number, bank: number }
 * }}
 */
export function aggregateCombinedSales(orders = [], billPayments = [], bills = [], options = {}) {
  const mode = options.mode === "monthly" ? "monthly" : "daily";
  const now = new Date();
  const year = options.year ? parseInt(String(options.year), 10) : now.getFullYear();
  const month = options.month
    ? String(options.month).padStart(2, "0")
    : String(now.getMonth() + 1).padStart(2, "0");

  const prefix = mode === "daily" ? `${year}-${month}` : String(year);

  // Generate timeline data points
  const points = [];
  if (mode === "daily") {
    const numDays = new Date(year, parseInt(month, 10), 0).getDate();
    for (let day = 1; day <= numDays; day++) {
      const dayStr = String(day).padStart(2, "0");
      const key = `${year}-${month}-${dayStr}`;
      points.push({
        key,
        label: String(day),
        online: 0,
        counter: 0,
        total: 0,
        ordersCount: 0,
        billsCount: 0,
      });
    }
  } else {
    for (let m = 1; m <= 12; m++) {
      const mStr = String(m).padStart(2, "0");
      const key = `${year}-${mStr}`;
      points.push({
        key,
        label: mStr,
        online: 0,
        counter: 0,
        total: 0,
        ordersCount: 0,
        billsCount: 0,
      });
    }
  }

  const pointMap = new Map();
  points.forEach((pt) => pointMap.set(pt.key, pt));

  const byMode = { cash: 0, upi: 0, bank: 0 };
  let onlineTotal = 0;
  let counterTotal = 0;

  // 1. Process paid online orders
  (Array.isArray(orders) ? orders : []).forEach((ord) => {
    if (ord && ord.payment_status === "paid") {
      const dateStr = String(ord.paid_at || ord.created_at || "").slice(0, 10);
      const matchKey = mode === "daily" ? dateStr : dateStr.slice(0, 7);
      const amt = parseNum(ord.total_price);

      if (amt > 0 && dateStr.startsWith(prefix)) {
        onlineTotal += amt;
        byMode.upi = round2(byMode.upi + amt);

        const pt = pointMap.get(matchKey);
        if (pt) {
          pt.online = round2(pt.online + amt);
          pt.total = round2(pt.total + amt);
          pt.ordersCount += 1;
        }
      }
    }
  });

  // 2. Process counter bill payments
  (Array.isArray(billPayments) ? billPayments : []).forEach((pmt) => {
    if (!pmt) return;
    const dateStr = String(pmt.paid_at || pmt.created_at || "").slice(0, 10);
    const matchKey = mode === "daily" ? dateStr : dateStr.slice(0, 7);
    const amt = parseNum(pmt.amount);
    const m = pmt.mode === "upi" ? "upi" : pmt.mode === "bank" ? "bank" : "cash";

    if (amt > 0 && dateStr.startsWith(prefix)) {
      counterTotal += amt;
      byMode[m] = round2(byMode[m] + amt);

      const pt = pointMap.get(matchKey);
      if (pt) {
        pt.counter = round2(pt.counter + amt);
        pt.total = round2(pt.total + amt);
        pt.billsCount += 1;
      }
    }
  });

  // 3. Process unpaid balance
  let unpaidBalance = 0;
  (Array.isArray(bills) ? bills : []).forEach((b) => {
    if (!b) return;
    const bal = parseNum(b.balance_amount);
    if (bal > 0) {
      unpaidBalance += bal;
    }
  });

  onlineTotal = round2(onlineTotal);
  counterTotal = round2(counterTotal);
  const combinedTotal = round2(onlineTotal + counterTotal);
  unpaidBalance = round2(unpaidBalance);

  return {
    mode,
    prefix,
    points,
    totals: {
      online: onlineTotal,
      counter: counterTotal,
      combined: combinedTotal,
      unpaidBalance,
    },
    byMode,
  };
}

/**
 * Generates RFC 4180 compliant CSV string for sales export.
 *
 * @param {object[]} points - timeline points
 * @param {object[]} bills - bill records
 * @param {string} prefix - year or year-month
 * @returns {string}
 */
export function generateSalesCSV(points = [], bills = [], prefix = "") {
  const escapeCell = (v) => {
    const s = String(v ?? "");
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines = [
    ["Date", "Online Earnings (₹)", "Counter Earnings (₹)", "Total Sales (₹)", "Orders", "Bills"].map(escapeCell).join(","),
  ];

  (points || []).forEach((pt) => {
    lines.push(
      [pt.key, pt.online, pt.counter, pt.total, pt.ordersCount, pt.billsCount]
        .map(escapeCell)
        .join(",")
    );
  });

  if (Array.isArray(bills) && bills.length > 0) {
    lines.push("");
    lines.push(["Bill No", "Date", "Customer", "Phone", "Total (₹)", "Paid (₹)", "Balance (₹)", "Status"].map(escapeCell).join(","));
    bills.forEach((b) => {
      lines.push(
        [
          formatBillNo(b.bill_no),
          String(b.created_at || "").slice(0, 10),
          b.customer_name || "Walk-in",
          b.phone || "",
          b.total_amount || 0,
          b.paid_amount || 0,
          b.balance_amount || 0,
          b.status || "",
        ]
          .map(escapeCell)
          .join(",")
      );
    });
  }

  return lines.join("\r\n");
}



