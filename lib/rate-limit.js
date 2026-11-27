/**
 * lib/rate-limit.js
 *
 * Sliding window rate limiter for public forms.
 * Enforces per-IP limits per Architecture.md:
 * - 20 upload links per hour
 * - 10 order submissions per hour
 *
 * Uses `createClient` from `@supabase/supabase-js` with SUPABASE_SECRET_KEY.
 * Falls back to an in-memory Map if Supabase is unconfigured or unavailable.
 */
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv, hasSupabaseConfig } from "./supabase-server.js";

// In-memory fallback cache
const memoryLimits = new Map();

let _rateLimitClient = null;
let _rateLimitCacheKey = "";
function getSupabaseClient() {
  if (!hasSupabaseConfig()) {
    return null;
  }
  const { url, key } = getSupabaseEnv();
  const cacheKey = `${url}|${key.slice(0, 8)}`;
  if (!_rateLimitClient || _rateLimitCacheKey !== cacheKey) {
    _rateLimitClient = createClient(url, key, {
      auth: { persistSession: false },
    });
    _rateLimitCacheKey = cacheKey;
  }
  return _rateLimitClient;
}

/**
 * Extracts client IP from standard proxy headers.
 * @param {Request} request
 * @returns {string}
 */
export function getClientIp(request) {
  if (!request || !request.headers) return "127.0.0.1";
  const headers = request.headers;
  const cfIp = headers.get?.("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const forwarded = headers.get?.("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0];
    if (first) return first.trim();
  }

  const realIp = headers.get?.("x-real-ip");
  if (realIp) return realIp.trim();

  return "127.0.0.1";
}

/**
 * Checks and increments rate limit counter.
 *
 * @param {string} key - e.g. "upload:1.2.3.4" or "order:1.2.3.4"
 * @param {number} maxRequests - allowed requests in window
 * @param {number} windowMs - window duration in milliseconds (default 1 hr = 3600000)
 * @returns {Promise<{ allowed: boolean, remaining: number, resetInSeconds: number }>}
 */
export async function checkRateLimit(key, maxRequests = 10, windowMs = 3600000) {
  const now = Date.now();

  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: record, error: fetchErr } = await supabase
        .from("rate_limits")
        .select("*")
        .eq("key", key)
        .maybeSingle();

      if (!fetchErr && record) {
        const windowStart = new Date(record.window_start).getTime();
        const elapsed = now - windowStart;

        if (elapsed < windowMs) {
          if (record.count >= maxRequests) {
            return {
              allowed: false,
              remaining: 0,
              resetInSeconds: Math.ceil((windowMs - elapsed) / 1000),
            };
          }

          await supabase
            .from("rate_limits")
            .update({ count: record.count + 1 })
            .eq("key", key);

          return {
            allowed: true,
            remaining: maxRequests - (record.count + 1),
            resetInSeconds: Math.ceil((windowMs - elapsed) / 1000),
          };
        } else {
          await supabase
            .from("rate_limits")
            .update({ count: 1, window_start: new Date(now).toISOString() })
            .eq("key", key);

          return {
            allowed: true,
            remaining: maxRequests - 1,
            resetInSeconds: Math.ceil(windowMs / 1000),
          };
        }
      } else {
        await supabase
          .from("rate_limits")
          .upsert({ key, count: 1, window_start: new Date(now).toISOString() });

        return {
          allowed: true,
          remaining: maxRequests - 1,
          resetInSeconds: Math.ceil(windowMs / 1000),
        };
      }
    }
  } catch {
    // Fall back to in-memory below
  }

  // ── In-Memory Fallback ──────────────────────────────────────────────────────
  let entry = memoryLimits.get(key);
  if (!entry || now - entry.windowStart >= windowMs) {
    entry = { count: 1, windowStart: now };
    memoryLimits.set(key, entry);
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetInSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (entry.count >= maxRequests) {
    const elapsed = now - entry.windowStart;
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds: Math.ceil((windowMs - elapsed) / 1000),
    };
  }

  entry.count += 1;
  const elapsed = now - entry.windowStart;
  return {
    allowed: true,
    remaining: maxRequests - entry.count,
    resetInSeconds: Math.ceil((windowMs - elapsed) / 1000),
  };
}
