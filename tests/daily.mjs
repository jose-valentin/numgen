import test from "node:test";
import assert from "node:assert/strict";
import { dailySet, dailyDone } from "../core/daily.ts";
import { dayNumber, initial, award } from "../core/progress.ts";
test("local daily set repeats exactly, rolls over and balances operations", () => {
  const day = dayNumber(Date.now());
  const q = dailySet(day);
  assert.deepEqual(q, dailySet(day));
  assert.notDeepEqual(q, dailySet(day + 1));
  assert.equal(new Set(q.map((q) => q.x + q.op + q.y)).size, 20);
  for (const op of ["+", "−", "×", "÷"])
    assert.equal(q.filter((x) => x.op === op).length, 5);
});
test("only a completed scored daily uses the local day's bonus", () => {
  const started = new Date(2026, 11, 17, 23, 59).getTime(),
    day = dayNumber(started);
  const rows = ["started", "incomplete"].map((status) => ({
    started,
    mode: "daily",
    settings: JSON.stringify({ status }),
  }));
  assert.equal(dailyDone(rows, day), false);
  rows.push({
    started,
    mode: "daily",
    settings: JSON.stringify({ status: "complete" }),
  });
  assert.ok(dailyDone(rows, day));
  assert.equal(dailyDone(rows, day + 1), false);
  const first = award(initial, 10, "daily", 10, day, true);
  const replay = award(
    first.progress,
    10,
    "daily",
    0,
    day,
    !dailyDone(rows, day),
  );
  assert.equal(first.earned, 60);
  assert.equal(replay.earned, 10);
  assert.equal(replay.progress.daily, 1);
});
