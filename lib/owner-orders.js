/**
 * lib/owner-orders.js
 *
 * Pure helpers for the owner orders queue:
 * - Today's earnings calculation from paid orders.
 * - File expiry and retention validation.
 * - Queue filtering by payment tab, service, and status.
 * - Waiting count calculation.
 */

/**
 * Calculates total earnings from paid orders for today.
 * An order counts as earnings if payment_status === 'paid' and paid_at is on the given date (default today).
 *
 * @param {object[]} orders
 * @param {Date|string} [targetDate]
 * @returns {number}
 */
export function calculateTodayEarnings(orders = [], targetDate = new Date()) {
  const d = new Date(targetDate);
  const targetDay = d.toISOString().slice(0, 10); // YYYY-MM-DD

  return orders.reduce((sum, order) => {
    if (order.payment_status !== "paid" || !order.paid_at) {
      return sum;
    }

    const paidDay = new Date(order.paid_at).toISOString().slice(0, 10);
    if (paidDay === targetDay) {
      const amt = Number(order.total_price);
      return sum + (isNaN(amt) ? 0 : amt);
    }
    return sum;
  }, 0);
}

/**
 * Checks whether an uploaded file is expired per service keep hours.
 *
 * @param {object} file - { delete_after, deleted_at }
 * @param {Date|number} [now]
 * @returns {boolean}
 */
export function isFileExpired(file, now = Date.now()) {
  if (!file) return true;
  if (file.deleted_at) return true;
  if (!file.delete_after) return false;

  const expiryTime = new Date(file.delete_after).getTime();
  const currentTime = typeof now === "number" ? now : new Date(now).getTime();
  return currentTime >= expiryTime;
}

/**
 * Counts waiting orders requiring owner action (pending, submitted, in_progress).
 *
 * @param {object[]} orders
 * @returns {number}
 */
export function countWaitingOrders(orders = []) {
  return orders.filter(
    (o) =>
      o.status === "pending" ||
      o.status === "submitted" ||
      o.status === "in_progress"
  ).length;
}

/**
 * Filters the orders queue by payment tab, service slug, and status.
 *
 * @param {object[]} orders
 * @param {object} filters
 * @param {"online"|"cash"|"all"} [filters.paymentTab="all"]
 * @param {string} [filters.serviceFilter="all"]
 * @param {string} [filters.statusFilter="all"]
 * @returns {object[]}
 */
export function filterOrders(orders = [], filters = {}) {
  const { paymentTab = "all", serviceFilter = "all", statusFilter = "all" } = filters;

  return orders.filter((order) => {
    // 1. Payment tab filter
    if (paymentTab === "online") {
      if (order.payment_method !== "upi") return false;
    } else if (paymentTab === "cash") {
      // Cash includes cash orders, requests, and contact inquiries
      if (order.payment_method === "upi") return false;
    }

    // 2. Service filter
    if (serviceFilter !== "all") {
      const matchSlug = order.service_slug === serviceFilter;
      const matchId = order.service_id === serviceFilter;
      const isContact = serviceFilter === "contact" && (order.answers?.is_contact || order.service_name_gu === "સંપર્ક વિનંતી");
      if (!matchSlug && !matchId && !isContact) return false;
    }

    // 3. Status filter
    if (statusFilter === "active") {
      if (order.status === "ready" || order.status === "collected" || order.status === "done") {
        return false;
      }
    } else if (statusFilter === "ready") {
      if (order.status !== "ready") return false;
    } else if (statusFilter === "done") {
      if (order.status !== "collected" && order.status !== "done") return false;
    }

    return true;
  });
}
