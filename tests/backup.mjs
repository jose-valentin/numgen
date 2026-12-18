import test from "node:test";
import assert from "node:assert/strict";
import { csv, validate, emptyData } from "../core/backup.ts";
test("backup round trip preserves settings and rejects unknown formats", () => {
  const data = emptyData();
  assert.deepEqual(validate(JSON.parse(JSON.stringify(data))), data);
  assert.throws(() => validate({ ...data, version: 2 }));
  assert.throws(() =>
    validate({ ...data, settings: { ...data.settings, enabled: [] } }),
  );
  assert.throws(() => validate({ ...data, profiles: [] }));
});
test("session and answer references survive restore", () => {
  const data = emptyData();
  data.sessions.push({
    id: "one",
    profile_id: "local",
    started: 10,
    duration_ms: 1200,
    mode: "count",
    settings: JSON.stringify({ enabled: ["+"], status: "complete" }),
    score: 1,
    accuracy: 1,
    average_ms: 1200,
    xp: 8,
  });
  data.questions.push({
    id: 1,
    profile_id: "local",
    session_id: "one",
    timestamp: 1210,
    mode: "count",
    operation: "+",
    x: 2,
    y: 2,
    expected: 4,
    submitted: 4,
    correct: 1,
    response_ms: 1200,
    input_method: "choice",
  });
  assert.equal(validate(data).questions.length, 1);
  data.questions[0].session_id = "orphan";
  assert.throws(() => validate(data));
});
test("CSV escapes quotes and guards formula cells", () => {
  const row = emptyData().profiles[0];
  row.name = '=SUM("1",2)';
  assert.ok(csv("profiles", [row]).includes(`"'=SUM(""1"",2)"`));
});
