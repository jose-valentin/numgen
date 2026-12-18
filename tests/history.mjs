import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { dayNumber, award, initial } from "../core/progress.ts";
import { queries, compare, qualifying, summary } from "../core/history.ts";
import { sql } from "../core/session.ts";
test("history includes existing answers, excludes incomplete sessions from streaks", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    readFileSync(new URL("../app/_layout.tsx", import.meta.url), "utf8").split(
      "\x60",
    )[1],
  );
  const now = Date.now();
  for (const id of ["1", "2", "3"]) {
    db.prepare(sql.start).run(
      id,
      now,
      "count",
      JSON.stringify({ status: "started" }),
    );
    db.prepare(sql.answer).run(
      id,
      now,
      "count",
      "×",
      7,
      8,
      56,
      56,
      1,
      950,
      "choice",
    );
    if (id !== "3")
      db.prepare(sql.finish).run(
        950,
        1,
        1,
        950,
        8,
        JSON.stringify({ status: "complete" }),
        id,
      );
  }
  assert.equal(db.prepare(queries.today).get().n, 3);
  assert.equal(summary(db.prepare(queries.answers).all()).ms, 950);
  const rows = db.prepare(queries.sessions).all();
  assert.deepEqual(qualifying(rows, 2), [dayNumber(now)]);
  assert.deepEqual(qualifying(rows, 3), []);
  assert.deepEqual(
    award(initial, 5, "a", 1, dayNumber(now), false, false).progress.days,
    [],
  );
  db.close();
});
test("rolling periods use local days without overlap across DST", () => {
  for (const n of [7, 30]) {
    const data = [0, n - 1, n, 2 * n - 1, 2 * n].map((i) => ({
      timestamp: new Date(2026, 2, 11 - i, 12).getTime(),
      correct: Number(i < n),
      response_ms: 1300,
    }));
    const [a, b] = compare(data, dayNumber(data[0].timestamp), n);
    assert.equal(a.n, 2);
    assert.equal(b.n, 2);
    assert.equal(a.accuracy, 100);
    assert.equal(b.accuracy, 0);
  }
});
