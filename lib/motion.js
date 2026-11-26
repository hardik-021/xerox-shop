/**
 * lib/motion.js
 *
 * Micro-motion library per Design.md:
 * - Pure vanilla JavaScript, zero dependencies, under 5 KB gzipped.
 * - Animate only transform and opacity. Never width, height, top, left.
 * - Respects prefers-reduced-motion and data-reduced-motion="true".
 * - Helpers: isReducedMotion, vibrate, odometer, scrambleText, startPolling.
 */

/**
 * Returns true if the user prefers reduced motion (system or owner toggle).
 * @returns {boolean}
 */
export function isReducedMotion() {
  if (typeof window === "undefined") return false;
  try {
    const system = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const owner = document.documentElement.getAttribute("data-reduced-motion") === "true";
    return Boolean(system || owner);
  } catch {
    return false;
  }
}

/**
 * Triggers haptic vibration if supported and allowed.
 * @param {number|number[]} pattern - Vibration duration in ms or pattern array
 */
export function vibrate(pattern = 20) {
  if (isReducedMotion()) return;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignored if device/browser disallows
    }
  }
}

/**
 * Plays a clean, short two-tone chime (520Hz then 660Hz) using the Web Audio API.
 * Design.md: "two quick tones, no sound file".
 */
export function playChime() {
  if (isReducedMotion()) return;
  if (typeof window === "undefined") return;

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    // First tone: 520Hz for 90ms
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(520, ctx.currentTime);
    gain1.gain.setValueAtTime(0.15, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.09);

    // Second tone: 660Hz for 130ms, starts after 70ms
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(660, ctx.currentTime + 0.07);
    gain2.gain.setValueAtTime(0, ctx.currentTime);
    gain2.gain.setValueAtTime(0.18, ctx.currentTime + 0.07);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.07);
    osc2.stop(ctx.currentTime + 0.2);
  } catch {
    // Audio context unavailable or blocked by browser policy
  }
}

/**
 * Animates a numeric value from startVal to endVal like an odometer.
 * Can accept a DOM element (sets innerText) or a callback function (receives formatted value).
 *
 * @param {HTMLElement|Function} target - DOM element or setter function (val => ...)
 * @param {number} startVal - Initial numeric value
 * @param {number} endVal - Target numeric value
 * @param {number} duration - Total animation time in ms (default 500)
 * @param {Function} formatter - Value formatter (default Math.round)
 * @returns {() => void} Cancel function
 */
export function odometer(
  target,
  startVal,
  endVal,
  duration = 500,
  formatter = (v) => Math.round(v)
) {
  const start = Number(startVal) || 0;
  const end = Number(endVal) || 0;

  const update = (val) => {
    const formatted = formatter(val);
    if (typeof target === "function") {
      target(formatted);
    } else if (target && typeof target === "object" && "innerText" in target) {
      target.innerText = String(formatted);
    }
  };

  if (isReducedMotion() || duration <= 0 || start === end) {
    update(end);
    return () => {};
  }

  let startTime = null;
  let rafId = null;
  let cancelled = false;

  const step = (timestamp) => {
    if (cancelled) return;
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);

    // Ease-out cubic: 1 - pow(1 - t, 3)
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (end - start) * eased;

    update(current);

    if (progress < 1) {
      rafId = requestAnimationFrame(step);
    } else {
      update(end);
    }
  };

  rafId = requestAnimationFrame(step);

  return () => {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}

/**
 * Scrambles uppercase alphanumeric characters for a fixed duration before locking to final string.
 *
 * @param {HTMLElement|Function} target - DOM element or setter function
 * @param {string} finalString - Target string (e.g. "K7P2QX")
 * @param {number} duration - Duration in ms (default 500)
 * @returns {() => void} Cancel function
 */
export function scrambleText(target, finalString = "", duration = 500) {
  const targetStr = String(finalString);
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

  const update = (str) => {
    if (typeof target === "function") {
      target(str);
    } else if (target && typeof target === "object" && "innerText" in target) {
      target.innerText = str;
    }
  };

  if (isReducedMotion() || duration <= 0 || !targetStr) {
    update(targetStr);
    return () => {};
  }

  let startTime = null;
  let rafId = null;
  let cancelled = false;

  const step = (timestamp) => {
    if (cancelled) return;
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Number of locked characters from left to right based on progress
    const lockedCount = Math.floor(progress * targetStr.length);

    let result = "";
    for (let i = 0; i < targetStr.length; i++) {
      if (i < lockedCount || progress >= 1) {
        result += targetStr[i];
      } else {
        result += chars[Math.floor(Math.random() * chars.length)];
      }
    }

    update(result);

    if (progress < 1) {
      rafId = requestAnimationFrame(step);
    } else {
      update(targetStr);
    }
  };

  rafId = requestAnimationFrame(step);

  return () => {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}

/**
 * Intelligent status polling helper:
 * - Checks every 10 seconds while tab is visible.
 * - Pauses immediately when tab is hidden (document.hidden).
 * - Resumes immediately on tab visible if interval has elapsed.
 * - Slows to 30 seconds after 5 minutes with no change.
 * - Stops completely when isStopped(data) returns true (e.g. order is collected).
 *
 * @param {() => Promise<any>} fetchFn - Async function fetching fresh data
 * @param {object} options
 * @param {number} [options.baseInterval=10000] - 10s default
 * @param {number} [options.slowInterval=30000] - 30s slow interval
 * @param {number} [options.slowAfterMs=300000] - 5 min (300,000ms) threshold for no change
 * @param {(data: any) => void} options.onData - Callback on each fetch
 * @param {(data: any) => boolean} [options.isStopped] - Returns true to stop polling
 * @returns {() => void} Tear-down function
 */
export function startPolling(fetchFn, options = {}) {
  const baseInterval = options.baseInterval ?? 10000;
  const slowInterval = options.slowInterval ?? 30000;
  const slowAfterMs = options.slowAfterMs ?? 300000;
  const onData = options.onData || (() => {});
  const isStopped = options.isStopped || (() => false);

  let timerId = null;
  let isTornDown = false;
  let isFetching = false;
  let lastDataHash = "";
  let lastChangeTime = Date.now();
  let lastFetchTime = Date.now();

  const getInterval = () => {
    const elapsedWithoutChange = Date.now() - lastChangeTime;
    return elapsedWithoutChange >= slowAfterMs ? slowInterval : baseInterval;
  };

  const scheduleNext = (delay) => {
    if (isTornDown) return;
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(tick, delay);
  };

  const tick = async () => {
    if (isTornDown || isFetching) return;

    // Pause if document is hidden in browser
    if (typeof document !== "undefined" && document.hidden) {
      return;
    }

    isFetching = true;
    lastFetchTime = Date.now();

    try {
      const data = await fetchFn();
      if (isTornDown) return;

      if (data) {
        const hash = typeof data === "object" ? JSON.stringify(data) : String(data);
        if (hash !== lastDataHash) {
          lastDataHash = hash;
          lastChangeTime = Date.now();
        }

        onData(data);

        if (isStopped(data)) {
          teardown();
          return;
        }
      }
    } catch {
      // Ignore network errors in polling loop, keep trying
    } finally {
      isFetching = false;
      if (!isTornDown) {
        scheduleNext(getInterval());
      }
    }
  };

  // Handle visibility change
  const handleVisibility = () => {
    if (typeof document === "undefined" || isTornDown) return;
    if (!document.hidden) {
      const timeSinceLast = Date.now() - lastFetchTime;
      const currentInterval = getInterval();
      if (timeSinceLast >= currentInterval) {
        tick();
      } else {
        scheduleNext(currentInterval - timeSinceLast);
      }
    } else {
      if (timerId) clearTimeout(timerId);
    }
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibility);
  }

  // Initial schedule
  scheduleNext(baseInterval);

  const teardown = () => {
    isTornDown = true;
    if (timerId) clearTimeout(timerId);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibility);
    }
  };

  return teardown;
}
