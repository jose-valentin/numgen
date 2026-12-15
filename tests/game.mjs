import test from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  generate,
  ops,
  issue,
  scoreAfter,
  verdict,
} from "../core/game.ts";
for (const op of ops)
  test(op + " respects ranges and options", () => {
    const s = {
      ...defaults,
      enabled: [op],
      ranges: { ...defaults.ranges, [op]: [0, 7, 5, 9] },
    };
    for (let i = 0; i < 2000; i++) {
      const { x, y, choices, answer } = generate(s);
      const first = op === "÷" ? y : x,
        second = op === "÷" ? answer : y;
      assert.ok(first >= 0 && first <= 7 && second >= 5 && second <= 9);
      assert.equal(
        answer,
        { "+": x + y, "−": x - y, "×": x * y, "÷": x / y }[op],
      );
      assert.ok(answer >= 0 && Number.isInteger(answer));
      assert.equal(new Set(choices).size, 4);
      assert.ok(choices.includes(answer));
    }
  });
test("impossible ranges and signed answers", () => {
  const s = {
    ...defaults,
    enabled: ["−"],
    ranges: { ...defaults.ranges, "−": [0, 0, 7, 7], "÷": [0, 0, 1, 2] },
  };
  assert.ok(issue(s, "−") && issue(s, "÷"));
  assert.equal(generate({ ...s, negatives: true }).answer, -7);
  assert.equal(verdict("-7", -7), "right");
  assert.equal(verdict("1", 12), "wait");
  assert.equal(verdict("13", 12), "wrong");
  assert.equal(scoreAfter(scoreAfter(0, true), false), 0.75);
});
