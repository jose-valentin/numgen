import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../core/game.ts";
import { adaptiveSet, rating } from "../core/adaptive.ts";
const s = { ...defaults, enabled: ["×"] };
const answer = { operation: "×", x: 7, y: 8, correct: 1, response_ms: 1800 };
test("accuracy moves ranges and pressure independently by operation", () => {
  const high = Array(20).fill(answer),
    low = high.map((a) => ({ ...a, correct: 0 }));
  assert.equal(rating(high, "+").level, 2);
  assert.ok(adaptiveSet(s, high).seconds < adaptiveSet(s, low).seconds);
  assert.ok(
    adaptiveSet(s, high, () => 0.99).questions[0].x >
      adaptiveSet(s, low, () => 0.99).questions[0].x,
  );
});
test("weighted review preserves division and avoids repeated review", () => {
  const { questions } = adaptiveSet(
    { ...s, enabled: ["÷"] },
    [{ ...answer, operation: "÷", x: 56, y: 7 }],
    () => 0.1,
  );
  assert.equal(questions[0].answer, 8);
  assert.notEqual(questions[1].x, 56);
  assert.equal(questions.length, 20);
});
test("slow missed facts get more review than fluent facts", () => {
  let seed = 2;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let weak = 0,
    strong = 0;
  for (let i = 0; i < 300; i++) {
    const q = adaptiveSet(
      s,
      [
        { ...answer, x: 2, y: 3, response_ms: 200 },
        { ...answer, correct: 0, response_ms: 6000 },
      ],
      rand,
    ).questions[0];
    if (q.x === 7 && q.y === 8) weak++;
    if (q.x === 2 && q.y === 3) strong++;
  }
  assert.ok(weak > strong);
});
