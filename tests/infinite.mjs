import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  challenge,
  initialRun,
  startingTime,
} from "../core/infinite.ts";
import { defaults, ops } from "../core/game.ts";
const q = { op: "+", x: 3, y: 4, answer: 7 };
test("bonus adjusts for reserve, complexity and retries", () => {
  const bonus = (left, problem = q, retry = false) =>
    advance(initialRun, problem, true, 1800, left, 1000, retry).delta;
  assert.ok(bonus(5000) > bonus(30000));
  assert.ok(bonus(30000) > bonus(50000));
  assert.ok(bonus(30000, { ...q, op: "×", x: 28, y: 13 }) > bonus(30000));
  assert.ok(bonus(30000, q, true) < bonus(30000));
  assert.equal(bonus(59999), 1);
});
test("fast play cannot bank minutes, multiplier caps and resets", () => {
  let left = startingTime,
    p = initialRun;
  for (let i = 1; i <= 500; i++) {
    left -= 100;
    p = advance(p, q, true, 100, left, i * 100);
    left += p.delta;
    assert.ok(left <= 60000 && left > 0);
  }
  assert.equal(p.multiplier, 4);
  assert.equal(p.difficulty, 1);
  let miss = advance(p, q, false, 100, 900, 5000);
  assert.equal(miss.delta, -900);
  assert.equal(miss.multiplier, 1);
  assert.equal(miss.chain, 0);
});
test("adaptive problems respect operation limits", () => {
  for (const op of ops)
    for (const level of [0.12, 0.5, 1]) {
      const settings = {
        ...defaults,
        enabled: [op],
        ranges: { ...defaults.ranges, [op]: [1, 21, 18, 24] },
      };
      for (let i = 0; i < 50; i++) {
        const { x, y, answer } = challenge(settings, level);
        const [a, b] = op === "÷" ? [y, answer] : [x, y];
        assert.ok(a >= 1 && a <= 21 && b >= 18 && b <= 24 && answer >= 0);
      }
    }
});
test("steady players of different speeds settle below their starting reserve", () => {
  for (const ms of [800, 2000, 4000]) {
    let left = startingTime,
      p = initialRun;
    for (let i = 1; i <= 50; i++) {
      left -= ms;
      assert.ok(left > 0);
      p = advance(p, q, true, ms, left, i * ms);
      left += p.delta;
    }
    assert.ok(left >= 9000 && left < 26000, String(left));
  }
});
