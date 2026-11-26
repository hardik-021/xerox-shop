/**
 * lib/retention.js
 *
 * Retention and file expiration logic per Architecture.md and Rules.md:
 * - Each file's keep time comes from its service.
 * - Files past delete_after expire.
 * - Files of orders collected more than 24 hours ago expire.
 * - Unattached uploads older than 24 hours expire.
 * - Backups older than 8 days are flagged as stale (turns dashboard card red).
 * - Orders, bills, and payments are never deleted.
 */

const ONE_HOUR_MS = 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * ONE_HOUR_MS;
const EIGHT_DAYS_MS = 8 * 24 * ONE_HOUR_MS;

/**
 * Checks whether an order_file is expired based on delete_after timestamp.
 * @param {object} file - { delete_after, deleted_at }
 * @param {Date|number|string} [now=new Date()]
 * @returns {boolean}
 */
export function isFileExpired(file, now = new Date()) {
  if (!file) return true;
  if (file.deleted_at) return true;
  if (!file.delete_after) return false;

  const deleteAfterTime = new Date(file.delete_after).getTime();
  const currentTime = new Date(now).getTime();

  return currentTime >= deleteAfterTime;
}

/**
 * Checks whether an unattached upload (no order_id) is older than 24 hours.
 * @param {object} file - { order_id, created_at, deleted_at }
 * @param {Date|number|string} [now=new Date()]
 * @returns {boolean}
 */
export function isUnattachedExpired(file, now = new Date()) {
  if (!file) return true;
  if (file.deleted_at) return true;
  if (file.order_id) return false; // attached to an order

  const createdTime = new Date(file.created_at || Date.now()).getTime();
  const currentTime = new Date(now).getTime();

  return currentTime - createdTime >= TWENTY_FOUR_HOURS_MS;
}

/**
 * Checks whether a file belonging to a collected order is older than 24h since collection.
 * @param {object} file - { deleted_at }
 * @param {object} order - { status, completed_at, updated_at }
 * @param {Date|number|string} [now=new Date()]
 * @returns {boolean}
 */
export function isCollectedOrderFileExpired(file, order, now = new Date()) {
  if (!file || !order) return false;
  if (file.deleted_at) return true;
  if (order.status !== "collected") return false;

  const collectedTime = new Date(order.completed_at || order.updated_at || Date.now()).getTime();
  const currentTime = new Date(now).getTime();

  return currentTime - collectedTime >= TWENTY_FOUR_HOURS_MS;
}

/**
 * Evaluates whether the last good backup is stale (older than 8 days or missing).
 * Per Architecture.md: "The dashboard shows the last good backup date and turns red when it is older than 8 days."
 * @param {Date|string|null} lastBackupDate
 * @param {Date|number|string} [now=new Date()]
 * @returns {{ isStale: boolean, daysAgo: number|null }}
 */
export function isBackupStale(lastBackupDate, now = new Date()) {
  if (!lastBackupDate) {
    return { isStale: true, daysAgo: null };
  }

  const backupTime = new Date(lastBackupDate).getTime();
  const currentTime = new Date(now).getTime();

  if (isNaN(backupTime)) {
    return { isStale: true, daysAgo: null };
  }

  const diffMs = currentTime - backupTime;
  const daysAgo = Math.floor(diffMs / (24 * ONE_HOUR_MS));

  return {
    isStale: diffMs >= EIGHT_DAYS_MS,
    daysAgo: Math.max(0, daysAgo),
  };
}
