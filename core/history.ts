export const queries = {
  all_questions:
    "SELECT * FROM questions WHERE profile_id='local' ORDER BY timestamp,id",
  answers:
    "SELECT timestamp,operation,x,y,correct,response_ms FROM questions WHERE profile_id='local' ORDER BY timestamp",
  sessions:
    "SELECT started,mode,score,duration_ms,xp,settings FROM sessions WHERE profile_id='local' ORDER BY started DESC",
  today:
    "SELECT count(*) AS n FROM questions WHERE profile_id='local' AND timestamp>=strftime('%s','now','localtime','start of day','utc')*1000",
};
export type Round = {
  started: number;
  mode: string;
  score: number;
  duration_ms: number;
  xp: number;
  settings: string;
};
export type Answer = {
  timestamp: number;
  operation: string;
  x: number;
  y: number;
  correct: number;
  response_ms: number;
};
import { dayNumber } from "./progress.ts";
export function qualifying(rounds: Round[], minimum: number) {
  const counts = new Map<number, number>();
  for (const r of rounds) {
    if (JSON.parse(r.settings).status !== "complete") continue;
    const day = dayNumber(r.started);
    counts.set(day, (counts.get(day) || 0) + 1);
  }
  return [...counts.keys()]
    .filter((d) => counts.get(d)! >= minimum)
    .sort((a, b) => a - b);
}
export function group<T>(items: T[], key: (v: T) => string) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(item);
  }
  return map;
}
export function summary(items: Answer[]) {
  const n = items.length,
    miss = items.reduce((a, q) => a + Number(!q.correct), 0);
  const ms = items.reduce((a, q) => a + q.response_ms, 0) / (n || 1);
  return { n, miss, ms, accuracy: n ? Math.round((100 * (n - miss)) / n) : 0 };
}
export function compare(items: Answer[], today: number, size: number) {
  const window = (end: number) =>
    summary(
      items.filter((q) => {
        const d = dayNumber(q.timestamp);
        return d <= end && d > end - size;
      }),
    );
  return [window(today), window(today - size)];
}
export function fact(q: Answer) {
  if (q.operation.startsWith("math:"))
    return q.operation.split(":").slice(2).join(":");
  return q.x + " " + q.operation + " " + q.y;
}
