import { generate, ops, type Settings, type Op } from "./game.ts";
import { fact, group, type Answer } from "./history.ts";

export type Attempt = Answer & { input_method: string };
type Sample = { q: Attempt; slow: boolean; miss: boolean };
const pair = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)];
const size = (x: number) => String(Math.abs(x)).length;
function bucket(q: Attempt) {
  const a = q.operation === "÷" ? q.x / q.y : q.x;
  return [
    q.input_method,
    q.operation,
    ...pair(size(a), size(q.y)),
    q.x < q.y && q.operation === "−",
  ].join("/");
}
export function skills(q: Attempt) {
  const { operation: op, x, y } = q;
  const a = x % 10,
    b = y % 10;
  if (op === "+") {
    const [i, j] = pair(a, b);
    return [
      (i + j >= 10 ? "Carry " : "Ones · ") + i + " + " + j,
      ...(i + j >= 10 ? ["Carrying into tens"] : []),
    ];
  }
  if (op === "−") {
    if (x < y) return ["Negative differences"];
    if (a < b)
      return [
        "Borrow · " + (10 + a) + " − " + b,
        Math.floor(x / 10) % 10 === 0 && x >= 100
          ? "Borrowing through zero"
          : "Borrowing into ones",
      ];
    return ["Ones · " + a + " − " + b];
  }
  const [i, j] = pair(op === "÷" ? x / y : x, y);
  return [
    "Fact family · " + i + " × " + j,
    ...[...new Set([i, j])]
      .filter((n) => n >= 2 && n <= 12)
      .map((n) => n + " times table"),
  ];
}
function valid(q: Attempt) {
  if (
    !ops.includes(q.operation as Op) ||
    ![q.x, q.y].every((n) => Number.isInteger(n) && n >= 0) ||
    q.y > 9999
  )
    return false;
  return q.operation === "÷"
    ? q.y > 0 && Number.isInteger(q.x / q.y) && q.x / q.y <= 9999
    : q.x <= 9999;
}
function target(key: string, samples: Sample[], pattern: boolean) {
  const recent = samples.slice(-12);
  const problems = recent.filter((x) => x.miss || x.slow);
  const enough =
    new Set(problems.map((x) => fact(x.q))).size >= (pattern ? 2 : 1);
  let clean = 0;
  for (
    let i = recent.length - 1;
    i >= 0 && !recent[i].miss && !recent[i].slow;
    i--
  )
    clean++;
  const need = pattern ? 5 : 3;
  const change =
    recent.length >= 6
      ? recent.slice(-3).filter((x) => x.miss || x.slow).length -
        recent.slice(-6, -3).filter((x) => x.miss || x.slow).length
      : null;
  return {
    key,
    pattern,
    source: problems.at(-1)?.q,
    misses: recent.filter((x) => x.miss).length,
    slow: recent.filter((x) => x.slow).length,
    clean,
    need,
    change,
    n: recent.length,
    active: enough && clean < need,
    mastered: enough && clean >= need,
  };
}
export function analyze(rows: Attempt[]) {
  const history = rows.filter(valid).sort((a, b) => a.timestamp - b.timestamp);
  const median = new Map<string, number>();
  for (const [key, list] of group(history, bucket)) {
    const times = list
      .filter((q) => q.correct && q.response_ms > 0)
      .slice(-60)
      .map((q) => q.response_ms)
      .sort((a, b) => a - b);
    if (times.length >= 6)
      median.set(
        key,
        (times[Math.floor((times.length - 1) / 2)] +
          times[Math.floor(times.length / 2)]) /
          2,
      );
  }
  const samples = history.map((q) => {
    const typical = median.get(bucket(q)) ?? Infinity;
    return {
      q,
      miss: !q.correct,
      slow:
        !!q.correct && q.response_ms > Math.max(typical * 1.6, typical + 1000),
    };
  });
  const all = Array.from(
    group(samples, (x) => fact(x.q)),
    ([key, list]) => target(key, list, false),
  );
  const patterns = new Map<string, Sample[]>();
  for (const item of samples)
    for (const key of skills(item.q)) {
      if (!patterns.has(key)) patterns.set(key, []);
      patterns.get(key)!.push(item);
    }
  for (const [key, list] of patterns) all.push(target(key, list, true));
  const active = all
    .filter((t) => t.active)
    .sort(
      (a, b) =>
        Number(b.pattern) - Number(a.pattern) ||
        b.misses * 2 + b.slow - b.clean - (a.misses * 2 + a.slow - a.clean) ||
        (b.source?.timestamp ?? 0) - (a.source?.timestamp ?? 0),
    );
  return {
    active,
    mastered: all.filter((t) => t.mastered),
    count: history.length,
  };
}
export type Review = ReturnType<typeof analyze>;
export function reviewSet(s: Settings, report: Review, random = Math.random) {
  const facts = report.active.filter((t) => !t.pattern);
  const patterns = report.active.filter((t) => t.pattern);
  const targets = facts.length ? facts : patterns;
  if (!targets.length) return [];
  const questions: ReturnType<typeof generate>[] = [];
  const seen = new Set<string>();
  function make(op: Op, x: number, y: number) {
    const a = op === "÷" ? y : x,
      b = op === "÷" ? x / y : y;
    return generate(
      {
        ...s,
        enabled: [op],
        negatives: true,
        ranges: { ...s.ranges, [op]: [a, a, b, b] },
      },
      random,
    );
  }
  for (let i = 0; i < 10; i++) {
    const index = Math.floor(i / 2);
    const source = targets[index % targets.length].source!;
    // Space repeat attempts across the set when only one or two facts are due.
    const exact =
      i % 2 === 0 &&
      (index < targets.length || (targets.length < 3 && index === 4));
    const focus =
      !exact && patterns.length ? patterns[index % patterns.length] : undefined;
    const q = focus?.source ?? source;
    let question = make(q.operation as Op, q.x, q.y);
    if (!exact) {
      for (let trial = 0; trial < 40; trial++) {
        let { x, y } = q,
          op = q.operation as Op;
        const int = (n: number) => Math.floor(random() * n);
        if (op === "+" || op === "−") {
          const variant = (v: number) =>
            (v % 10) +
            10 * int(Math.min(1000, Math.max(6, 10 ** (size(v) - 1))));
          x = variant(x);
          y = variant(y);
          if (op === "−" && x < y !== q.x < q.y) continue;
          if (focus?.key === "Borrowing through zero") {
            x = 100 * (1 + int(9)) + (q.x % 10);
            if (x < y) continue;
          }
        } else {
          let a = op === "÷" ? x / y : x,
            b = y;
          if (focus?.key.endsWith("times table")) {
            a = parseInt(focus.key);
            b = 2 + int(11);
          } else if (trial > 6) {
            b = 2 + int(11);
          }
          if (int(2)) [a, b] = [b, a];
          op = int(2) && b ? "÷" : "×";
          x = op === "÷" ? a * b : a;
          y = b;
        }
        if (focus && !skills({ ...q, operation: op, x, y }).includes(focus.key))
          continue;
        if (seen.has(x + " " + op + " " + y)) continue;
        question = make(op, x, y);
        break;
      }
    }
    seen.add(question.x + " " + question.op + " " + question.y);
    questions.push(question);
  }
  return questions;
}
