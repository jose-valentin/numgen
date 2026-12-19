import test from "node:test";
import assert from "node:assert/strict";
import {
  advancedSet,
  makeAdvanced,
  units,
  editAnswer,
  parseAnswer,
} from "../core/advanced.ts";
let seed = 17;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const topic of units)
  test(topic + " yields four distinct answers and exact solutions", () => {
    for (let i = 0; i < 400; i++) {
      const q = makeAdvanced(topic, random),
        p = q.detail.prompt;
      assert.equal(new Set(q.choices).size, 4);
      assert.deepEqual(q.detail.labels.map(parseAnswer), q.choices);
      assert.equal(q.answer, parseAnswer(q.detail.solution));
      assert(q.choices.includes(q.answer));
      const [a, b, c, d] = p.match(/\d+(?:\.\d+)?/g).map(Number);
      const expected = {
        fractions: a / b + (p.includes("−") ? -c / d : c / d),
        decimals: a + (p.includes("−") ? -b : b),
        percent: (a * b) / 100,
        discounts: b * (1 - a / 100),
        powers: a ** (p.endsWith("²") ? 2 : 3),
        roots: Math.sqrt(a),
        signed: -a + (p.includes(" − ") ? -1 : 1) * (p.includes("(") ? -b : b),
        order: p.startsWith("(") ? (a + b) * c : a + b * c,
        missing: p.includes("×") ? b / a : b - a,
      }[topic];
      assert(Math.abs(expected - q.answer) < 1e-9, p);
    }
  });
test("mixed sets cover every topic", () => {
  const set = advancedSet("mix", random);
  assert.equal(set.length, 12);
  assert.equal(new Set(set.map((q) => q.detail.topic)).size, units.length);
});
test("fraction equivalents, decimal input and editing", () => {
  assert.equal(parseAnswer("2/4"), parseAnswer(".50"));
  assert.equal(parseAnswer("2/6"), parseAnswer("1/3"));
  for (const s of ["1/0", "1/", "-", "2.", "1//2", ""])
    assert.equal(parseAnswer(s), null);
  assert.equal(["±", "2", "⌫", "3"].reduce(editAnswer, ""), "-3");
  assert.equal([".", "5", "/"].reduce(editAnswer, ""), "0.5");
});
