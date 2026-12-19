import { validCollection } from "./rewards.ts";
import { defaults, issue, ops, type Settings } from "./game.ts";
import { units } from "./advanced.ts";
export const columns = {
  profiles: "id,name,avatar,created",
  sessions:
    "id,profile_id,started,duration_ms,mode,settings,score,accuracy,average_ms,xp",
  questions:
    "id,profile_id,session_id,timestamp,mode,operation,x,y,expected,submitted,correct,response_ms,input_method",
};
export type Table = keyof typeof columns;
export type Row = Record<string, number | string>;
export type Snapshot = {
  format: "numgen";
  version: 1;
  settings: Settings;
  profiles: Row[];
  sessions: Row[];
  questions: Row[];
};
export function emptyData(): Snapshot {
  return {
    format: "numgen",
    version: 1,
    settings: {
      ...defaults,
      book: 0,
      infinite: false,
      problemPosition: "Center",
      problemSize: 0,
    },
    profiles: [
      { id: "local", name: "Me", avatar: "#c2fa78", created: Date.now() },
    ],
    sessions: [],
    questions: [],
  };
}
function check(v: unknown): asserts v {
  if (!v) throw Error("Invalid Numgen backup");
}
function setup(s: Settings) {
  check(
    Array.isArray(s.enabled) &&
      s.enabled.length > 0 &&
      s.enabled.every((op) => ops.includes(op)),
  );
  check(
    ops.every(
      (op) =>
        Array.isArray(s.ranges[op]) &&
        s.ranges[op].length === 4 &&
        (!s.enabled.includes(op) || !issue(s, op)),
    ),
  );
  check(
    [s.count, s.seconds].every(
      (n) => Number.isInteger(n) && n > 0 && n <= 9999,
    ),
  );
  check(
    typeof s.fixed === "boolean" &&
      typeof s.typed === "boolean" &&
      typeof s.negatives === "boolean",
  );
  check(s.infinite === undefined || typeof s.infinite === "boolean");
  check(!(s.infinite && s.fixed));
}
export function validate(b: Snapshot) {
  check(b.format === "numgen" && b.version === 1);
  const s = b.settings;
  for (const [k, v] of Object.entries(defaults))
    check(typeof s[k as keyof Settings] === typeof v);
  setup(s);
  check(
    Array.isArray(s.presets) &&
      s.presets.every((p) => {
        setup(p.setup as Settings);
        return typeof p.name === "string";
      }),
  );
  check(
    s.audio &&
      ["clean", "silent", "card", "smoky", "bop", "block"].includes(
        s.audio.pack,
      ),
  );
  for (const [k, v] of Object.entries(defaults.audio))
    check(typeof s.audio[k as keyof Settings["audio"]] === typeof v);
  check(s.goal > 0 && s.minimum > 0 && [10, 13, 16].includes(s.small));
  check(
    ["Right", "Left"].includes(s.side) &&
      ["Reading", "Blank", "Animation"].includes(s.backdrop),
  );
  check(
    [s.audio.master, s.audio.music, s.audio.effects, s.audio.intensity].every(
      (n) => n >= 0 && n <= 100,
    ),
  );
  const p = s.progress;
  if (p.collection !== undefined) check(validCollection(p.collection));
  check(p.longestRun === undefined || Number.isFinite(p.longestRun));
  check(
    Number.isFinite(p.xp) &&
      p.xp >= 0 &&
      Number.isInteger(p.daily) &&
      Array.isArray(p.days) &&
      p.days.every(Number.isInteger) &&
      Array.isArray(p.pending) &&
      p.pending.every((x) => typeof x === "string") &&
      p.bests &&
      Object.values(p.bests).every(Number.isFinite),
  );
  check(s.book === undefined || [0, 1, 2].includes(s.book));
  check(!s.problemSize || [13, 18, 28].includes(s.problemSize));
  check(
    !s.problemPosition ||
      [
        "Top left",
        "Top right",
        "Bottom left",
        "Bottom right",
        "Center",
      ].includes(s.problemPosition),
  );
  const ids = new Set<string | number>();
  for (const table of Object.keys(columns) as Table[]) {
    check(Array.isArray(b[table]));
    for (const row of b[table]) {
      for (const key of columns[table].split(",")) {
        const text =
          [
            "profile_id",
            "session_id",
            "name",
            "avatar",
            "mode",
            "settings",
            "operation",
            "input_method",
          ].includes(key) ||
          (key === "id" && table !== "questions");
        check(text ? typeof row[key] === "string" : Number.isFinite(row[key]));
      }
      if (table === "profiles")
        check(row.id === "local" && /^#[0-9a-f]{6}$/i.test(String(row.avatar)));
      else check(row.profile_id === "local");
      if (table === "sessions") {
        check(!ids.has(row.id));
        ids.add(row.id);
        const info = JSON.parse(String(row.settings));
        check(
          info &&
            Array.isArray(info.enabled) &&
            info.enabled.every((op: any) => ops.includes(op)),
        );
      }
      if (table === "questions")
        check(
          ids.has(row.session_id) &&
            (ops.includes(row.operation as any) ||
              (String(row.mode).startsWith("advanced-") &&
                units.some((id) =>
                  String(row.operation).startsWith("math:" + id + ":"),
                ))) &&
            [0, 1].includes(+row.correct),
        );
    }
  }
  check(b.profiles.length === 1);
  return b;
}
export function csv(table: Table, rows: Row[]) {
  const keys = columns[table].split(",");
  return (
    [
      columns[table],
      ...rows.map((row) =>
        keys
          .map((k) => {
            const v = row[k];
            if (typeof v === "number") return String(v);
            const safe = /^[\s]*[=+@-]/.test(v) ? "'" + v : v;
            return '"' + safe.replaceAll('"', '""') + '"';
          })
          .join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}
