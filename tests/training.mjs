import test from "node:test";
import assert from "node:assert/strict";
import { drills, monday, weeklySet, training } from "../core/training.ts";
import { dayNumber } from "../core/progress.ts";
const now = new Date(2026, 11, 18, 12).getTime(),
  day = dayNumber(now);
const rows = (n, operation = "+", correct = 1, age = 0) =>
  Array.from({ length: n }, () => ({
    timestamp: now - age * 86400000,
    operation,
    correct,
    response_ms: 1200,
  }));
test("weekly set changes on Monday and stays identical through Sunday", () => {
  assert.equal(monday(day), day - 4);
  assert.deepEqual(weeklySet(day - 4), weeklySet(day + 2));
  assert.notDeepEqual(weeklySet(day), weeklySet(day + 3));
  assert.equal(weeklySet(day).length, 20);
});
test("rank thresholds and last forty attempts", () => {
  for (const [n, rank] of [
    [9, "Unranked"],
    [10, "Steady"],
    [20, "Strong"],
    [30, "Expert"],
  ])
    assert.equal(training(rows(n), day).skills[0].rank, rank);
  assert.equal(
    training([...rows(40), ...rows(40, "+", 0)], day).skills[0].rank,
    "Learning",
  );
});
test("recommend missed advanced skill then retire after practice", () => {
  const skill = "math:fractions:1/2 + 1/2";
  const data = [...rows(20, "+", 1, 3), ...rows(11, skill, 0, 1)];
  assert.equal(training(data, day).plan[0].id, "fractions");
  assert.ok(
    !training([...data, ...rows(12, skill)], day).plan.some(
      (s) => s.id === "fractions",
    ),
  );
});
test("report uses adjacent local weeks excluding future answers", () => {
  const r = training(
    [0, 6, 7, 13, 14, -1].flatMap((age) => rows(1, "+", 1, age)),
    day,
  );
  assert.equal(r.current.n, 2);
  assert.equal(r.previous.days, 2);
});
test("all thirteen training links produce focused sets", () => {
  const { skills } = training([], day);
  assert.equal(skills.length, 13);
  for (const { id } of skills) {
    const q = drills(id);
    assert.equal(q.length, 12);
    assert.ok(q.every((v) => (v.detail?.topic ?? v.op) === id));
  }
});
