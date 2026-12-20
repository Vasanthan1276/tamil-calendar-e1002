import test from "node:test";
import assert from "node:assert/strict";
import { singaporeDay, dateKey, assertFreshDate, assertCalendarData, checkHttp, withRetry } from "./calendar-reliability.mjs";

test("Singapore midnight and source date", () => {
  assert.equal(singaporeDay(new Date("2026-12-19T16:00:00Z")), "2026-12-20");
  assert.equal(dateKey("20 December 2026 Sunday"), "2026-12-20");
  assert.throws(() => assertFreshDate("19 December 2026 Saturday", "2026-12-20"));
  assert.throws(() => assertFreshDate("Access denied", "2026-12-20"));
  assert.throws(() => assertFreshDate("21 December 2026 Monday", "2026-12-20"));
  assert.throws(() => assertCalendarData({date: "20 December 2026 Sunday"}, "2026-12-20"));
});

test("transient timeout recovers", async () => {
  let calls = 0; const waits = [];
  const result = await withRetry("test", async () => {
    if (++calls < 3) throw new Error("timeout");
    return "fresh";
  }, { wait: async ms => waits.push(ms) });
  assert.equal(result, "fresh");
  assert.deepEqual(waits, [5000, 10000]);
});

test("persistent failure is bounded", async () => {
  let calls = 0; const waits = [];
  await assert.rejects(withRetry("test", async () => {
    calls++; checkHttp(503);
  }, { wait: async ms => waits.push(ms) }));
  assert.equal(calls, 4);
  assert.deepEqual(waits, [5000, 10000, 20000]);
});

test("permanent HTTP failure is not retried", async () => {
  let calls = 0;
  await assert.rejects(withRetry("test", async () => {
    calls++; checkHttp(404);
  }, { wait: async () => assert.fail("unexpected retry") }));
  assert.equal(calls, 1);
});
