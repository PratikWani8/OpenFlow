import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  recordQuizReview,
  parseReviewQueue,
  rateReviewEntry,
  removeReviewEntry,
  scheduleReview,
} from "../lib/review-queue.ts";

test("successful recalls advance to 3, 7, 21 and 45 days and stay capped", () => {
  let entry = { id: "pair-budget", dueDate: "2026-12-15", streak: 0 };
  for (const [index, days] of [3, 7, 21, 45, 45].entries()) {
    const today = entry.dueDate;
    entry = scheduleReview(entry, "remembered", today);
    assert.deepEqual(entry, { id: "pair-budget", dueDate: addDays(today, days), streak: index + 1 });
  }
  const late = scheduleReview({ ...entry, streak: 99 }, "remembered", "2027-01-01");
  assert.equal(late.dueDate, "2027-02-15");
});

test("guest quiz misses, early retries, overdue recalls and resets preserve other entries", t => {
  const ids = new Set(["sql", "other"]);
  const other = { id: "other", dueDate: "2026-12-25", streak: 2 };
  let raw = JSON.stringify({ version: 1, entries: [other] });
  let writes = 0;
  globalThis.window = { localStorage: {
    getItem: () => raw,
    setItem: (_, value) => { raw = value; writes++; },
  } };
  t.after(() => { delete globalThis.window; });
  const answer = (correct, date) => recordQuizReview(ids, "sql", correct, date).dueDate;
  assert.equal(answer(true, "2026-12-20"), undefined);
  assert.equal(writes, 0);
  assert.equal(answer(false, "2026-12-20"), "2026-12-21");
  assert.equal(answer(true, "2026-12-20"), "2026-12-21");
  assert.equal(writes, 1);
  assert.equal(answer(true, "2026-12-23"), "2026-12-26");
  assert.equal(answer(false, "2026-12-24"), "2026-12-26");
  assert.equal(answer(true, "2026-12-26"), "2027-01-02");
  assert.equal(answer(false, "2027-01-02"), "2027-01-03");
  assert.deepEqual(parseReviewQueue(raw, ids), [other, { id: "sql", dueDate: "2027-01-03", streak: 0 }]);
  raw = "{";
  assert.ok(recordQuizReview(ids, "sql", false).warning);
  assert.equal(raw, "{");
});

test("a failed queue write never announces a saved date", t => {
  globalThis.window = { localStorage: {
    getItem: () => null,
    setItem: () => { throw new Error("quota"); },
  } };
  t.after(() => { delete globalThis.window; });
  const result = recordQuizReview(new Set(["sql"]), "sql", false);
  assert.ok(result.warning);
  assert.equal(result.dueDate, undefined);
});

test("scheduleReview resets streak and schedules tomorrow on Again", () => {
  const entry = { id: "pair-budget", dueDate: "2026-12-15", streak: 3 };
  const next = scheduleReview(entry, "again", "2026-12-15");
  assert.deepEqual(next, { id: "pair-budget", dueDate: "2026-12-16", streak: 0 });
});

test("addDays handles month and year rollover", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2024-02-28", 1), "2024-02-29");
});

test("parseReviewQueue filters unknown IDs and malformed entries", () => {
  const known = new Set(["pair-budget"]);
  const raw = JSON.stringify({
    version: 1,
    entries: [
      { id: "pair-budget", dueDate: "2026-12-15", streak: 2 },
      { id: "unknown-id", dueDate: "2026-12-15", streak: 0 },
      { id: "pair-budget", dueDate: "bad-date", streak: 0 },
      { id: "pair-budget", dueDate: "2026-99-99", streak: 0 },
      { id: "pair-budget", dueDate: "2026-02-30", streak: 0 },
    ],
  });
  assert.deepEqual(parseReviewQueue(raw, known), [
    { id: "pair-budget", dueDate: "2026-12-15", streak: 2 },
  ]);
});

test("rateReviewEntry rejects stale entries that were already scheduled in another tab", () => {
  const staleExpected = { id: "pair-budget", dueDate: "2026-12-15", streak: 0 };
  const current = [{ id: "pair-budget", dueDate: "2026-12-16", streak: 1 }];
  const res = rateReviewEntry(current, staleExpected, "remembered", "2026-12-15");
  assert.equal(res.stale, true);
  assert.deepEqual(res.entries, current);
});

test("removeReviewEntry rejects stale entries when replaced in another tab", () => {
  const staleExpected = { id: "pair-budget", dueDate: "2026-12-15", streak: 2 };
  const current = [{ id: "pair-budget", dueDate: "2026-12-15", streak: 0 }];
  const res = removeReviewEntry(current, staleExpected);
  assert.equal(res.stale, true);
  assert.deepEqual(res.entries, current);
});
