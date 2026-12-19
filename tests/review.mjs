import test from "node:test";
import assert from "node:assert/strict";
import { analyze, reviewSet, skills } from "../core/review.ts";
import { defaults } from "../core/game.ts";
const a = {
  operation: "+",
  x: 17,
  y: 19,
  correct: 0,
  input_method: "choice",
  timestamp: 1,
  response_ms: 1500,
};
const b = { ...a, x: 37, y: 59 };
test("a single failure brings back the exact fact without diagnosing a pattern", () => {
  assert.equal(analyze([a, a]).active.length, 1);
  assert.deepEqual(reviewSet(defaults, analyze([])), []);
});
test("related misses generate fresh carry practice and preserve the originals", () => {
  const report = analyze([a, b]);
  assert.ok(report.active.some((t) => t.key === "Carry 7 + 9"));
  const set = reviewSet(defaults, report);
  assert.equal(set.length, 10);
  assert.ok(set.some((q) => q.x === 17 && q.y === 19));
  assert.ok(set.some((q) => q.x === 37 && q.y === 59));
  assert.ok(
    set.every(
      (q) => q.x % 10 === 7 && q.y % 10 === 9 && q.choices.includes(q.answer),
    ),
  );
});
test("personal pace needs six comparable answers and separates input methods", () => {
  const fast = { ...a, correct: 1 };
  const slow = { ...fast, x: 27, response_ms: 4600, timestamp: 2 };
  assert.equal(analyze([...Array(4).fill(fast), slow]).active.length, 0);
  assert.equal(
    analyze([...Array(7).fill(fast), { ...slow, input_method: "typed" }]).active
      .length,
    0,
  );
  assert.equal(analyze([...Array(7).fill(fast), slow]).active[0].slow, 1);
});
test("mastered facts leave review and can return", () => {
  const seq = [a, ...Array(3).fill({ ...a, correct: 1, timestamp: 2 })];
  assert.equal(analyze(seq).active.length, 0);
  assert.equal(analyze(seq).mastered.length, 1);
  assert.equal(analyze([...seq, { ...a, timestamp: 4 }]).active.length, 1);
});
test("detects borrowing through zero and groups inverse facts", () => {
  assert.ok(
    skills({ ...a, x: 302, y: 7, operation: "−" }).includes(
      "Borrowing through zero",
    ),
  );
  const m = { ...a, x: 7, y: 8, operation: "×" },
    d = { ...a, x: 56, y: 7, operation: "÷" };
  assert.ok(
    analyze([m, d]).active.some((t) => t.key === "Fact family · 7 × 8"),
  );
  for (const q of reviewSet(defaults, analyze([m, d])))
    assert.equal(q.answer, q.op === "×" ? q.x * q.y : q.x / q.y);
});
