import test from "node:test";
import assert from "node:assert/strict";
import { initial } from "../core/progress.ts";
import {
  rewards,
  collection,
  prizes,
  openBox,
  validCollection,
} from "../core/rewards.ts";
import { emptyData, validate } from "../core/backup.ts";
const round = {
  total: 10,
  correct: 10,
  average: 2800,
  mode: "count",
  record: false,
  levelUp: false,
  complete: true,
  survival: 0,
};
test("existing profiles get one welcome box and retain all progress", () => {
  const p = { ...initial, xp: 240 };
  const first = openBox(p, () => 0);
  assert.equal(first.progress.xp, 240);
  assert.equal(openBox(first.progress), null);
  assert.equal(collection(p).boxes, 1);
});
test("milestones award once and simultaneous triggers yield one box", () => {
  const first = rewards(initial, { ...round, levelUp: true });
  assert.deepEqual(first.badges, ["First cast", "Perfect ten"]);
  assert.equal(collection(first.progress).boxes, 2);
  assert.equal(rewards(first.progress, round).box, false);
  assert.equal(rewards(initial, { ...round, complete: false }).box, false);
  assert.equal(
    rewards(initial, { ...round, mode: "daily-practice" }).box,
    false,
  );
});
test("record and speed chances have deterministic boundaries", () => {
  const r = { ...round, record: true, average: 1500 };
  const p = rewards(initial, r).progress;
  for (const [record, average, chance] of [
    [true, 1500, 0.7],
    [true, 2900, 0.5],
    [false, 1500, 0.35],
  ]) {
    const item = { ...r, record, average };
    assert(rewards(p, item, () => chance - 0.001).box);
    assert(!rewards(p, item, () => chance).box);
  }
});
test("duplicate protection, finite supply and backup validation", () => {
  let p = initial;
  for (let i = 0; i < prizes.length; i++) {
    p = openBox(p, () => 0.99).progress;
    p = rewards(p, { ...round, levelUp: true }).progress;
    assert(validCollection(collection(p)));
  }
  assert.equal(new Set(collection(p).owned).size, prizes.length);
  assert.equal(collection(p).boxes, 0);
  assert.equal(openBox(p), null);
  const b = emptyData();
  b.settings.progress = p;
  assert.deepEqual(validate(JSON.parse(JSON.stringify(b))), b);
  assert.throws(() =>
    validate({
      ...b,
      settings: {
        ...b.settings,
        progress: { ...p, collection: { boxes: -1 } },
      },
    }),
  );
});
