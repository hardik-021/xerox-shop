import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isReducedMotion, odometer, scrambleText, startPolling } from "./motion.js";

describe("Phase 5M: lib/motion.js helpers", () => {
  it("isReducedMotion returns false in node environment safely", () => {
    assert.strictEqual(isReducedMotion(), false);
  });

  it("odometer immediately resolves when start === end", () => {
    let result = null;
    odometer((val) => { result = val; }, 10, 10, 500);
    assert.strictEqual(result, 10);
  });

  it("odometer immediately resolves when duration is 0", () => {
    let result = null;
    odometer((val) => { result = val; }, 0, 150, 0);
    assert.strictEqual(result, 150);
  });

  it("scrambleText resolves to finalString when duration is 0", () => {
    let result = "";
    scrambleText((str) => { result = str; }, "K7P2QX", 0);
    assert.strictEqual(result, "K7P2QX");
  });

  it("startPolling schedules calls and stops when isStopped returns true", async () => {
    let count = 0;
    let stopped = false;

    const stop = startPolling(
      async () => {
        count++;
        return { status: count >= 2 ? "collected" : "in_progress", count };
      },
      {
        baseInterval: 10,
        slowInterval: 20,
        slowAfterMs: 50,
        onData: (data) => {
          if (data.status === "collected") {
            stopped = true;
          }
        },
        isStopped: (data) => data.status === "collected",
      }
    );

    // Wait 60ms to let 2 ticks run
    await new Promise((r) => setTimeout(r, 60));
    stop();

    assert.ok(count >= 2, `Expected at least 2 ticks, got ${count}`);
    assert.strictEqual(stopped, true);
  });
});
