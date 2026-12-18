import test from "node:test";
import assert from "node:assert/strict";
import {
  levelAt,
  answerXP,
  streaks,
  award,
  initial,
} from "../core/progress.ts";
test("level thresholds have no gaps", () => {
  for (let n = 1; n < 90; n++) {
    const xp = 20 * (n - 1) * (n + 4);
    assert.equal(levelAt(xp).level, n);
    assert.equal(levelAt(xp).fraction, 0);
    assert.equal(levelAt(levelAt(xp).next - 1).level, n);
  }
});
test("difficulty, time and record bonuses", () => {
  assert.ok(answerXP("×", 83, 22, 330) < answerXP("×", 920, 220, 330));
  assert.ok(answerXP("+", 3, 5, 3000) < answerXP("+", 3, 5, 500));
  const one = award(initial, 30, "t", 3, 10);
  const two = award(one.progress, 50, "t", 5, 10);
  assert.equal(two.earned, 70);
  assert.equal(two.progress.days.length, 1);
  assert.equal(award(two.progress, 50, "t", 5, 11).earned, 55);
  assert.equal(award(two.progress, 50, "t", 5, 11, true).earned, 105);
  assert.deepEqual(streaks([8, 9, 10, 13], 16), { current: 0, longest: 3 });
});
