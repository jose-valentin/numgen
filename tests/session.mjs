import test from "node:test";
import assert from "node:assert/strict";
import { metrics, sql } from "../core/session.ts";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
test("empty timed session", () =>
  assert.deepEqual(metrics({ total: 0, response: 0, correct: 0 }), {
    accuracy: 0,
    average: 0,
  }));
test("session and response rows persist", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    readFileSync(new URL("../app/_layout.tsx", import.meta.url), "utf8").split(
      "\x60",
    )[1],
  );
  db.prepare(sql.start).run("r", 100, "count", "{}");
  db.prepare(sql.answer).run(
    "r",
    700,
    "count",
    "+",
    3,
    4,
    7,
    7,
    1,
    600,
    "typed",
  );
  db.prepare(sql.answer).run(
    "r",
    1500,
    "count",
    "+",
    3,
    4,
    7,
    8,
    0,
    800,
    "typed",
  );
  const { average, accuracy } = metrics({
    total: 2,
    response: 1400,
    correct: 1,
  });
  db.prepare(sql.finish).run(1400, 0.75, accuracy, average, 8, "{}", "r");
  assert.equal(db.prepare("SELECT count(*) n FROM questions").get().n, 2);
  assert.equal(
    db.prepare("SELECT average_ms FROM sessions").get().average_ms,
    700,
  );
  assert.equal(accuracy, 0.5);
});
