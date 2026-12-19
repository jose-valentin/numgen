import { ops, type Op } from "./game.ts";
import { units, title, advancedSet, type Topic } from "./advanced.ts";
import { summary, group, type Answer } from "./history.ts";
import { dayNumber } from "./progress.ts";
import { dailySet } from "./daily.ts";
export type Skill = Op | Topic;
export function skillName(k: Skill) {
  return (
    ["Addition", "Subtraction", "Multiplication", "Division"][
      ops.indexOf(k as Op)
    ] ?? title(k as Topic)
  );
}
export const monday = (d: number) => d - ((((d + 3) % 7) + 7) % 7);
export const weeklySet = (d: number) => dailySet(monday(d) ^ 0x51f012);
export function drills(k: Skill) {
  if (units.includes(k as Topic)) return advancedSet(k as Topic);
  const seed = Math.floor(Math.random() * 2147483647);
  return [0, 1, 2]
    .flatMap((i) => dailySet(seed + i))
    .filter((q) => q.op === k)
    .slice(0, 12);
}
export function training(history: Answer[], day: number) {
  const all = history.filter((a) => dayNumber(a.timestamp) <= day);
  const buckets = group(all, (a) =>
    a.operation.startsWith("math:") ? a.operation.split(":")[1] : a.operation,
  );
  const skills = [...ops, ...units].map((id) => {
    const list = buckets.get(id) ?? [],
      recent = list.slice(-40);
    const { accuracy, n, ms } = summary(recent);
    const rank =
      n < 10
        ? "Unranked"
        : accuracy >= 95 && n >= 30
          ? "Expert"
          : accuracy >= 85 && n >= 20
            ? "Strong"
            : accuracy >= 70
              ? "Steady"
              : "Learning";
    return {
      id,
      accuracy,
      n,
      ms,
      rank,
      today: list.filter((a) => dayNumber(a.timestamp) === day).length,
      last: list.at(-1)?.timestamp ?? 0,
    };
  });
  const weight = (s: (typeof skills)[number]) =>
    s.n >= 10 && s.accuracy < 85
      ? s.accuracy
      : s.n > 0 && s.n < 10
        ? 90
        : !s.n
          ? 95
          : 100 + s.accuracy;
  const plan = skills
    .filter((a) => a.today < 12)
    .sort((a, b) => weight(a) - weight(b) || a.last - b.last)
    .slice(0, 3);
  const week = (end: number) => {
    const rows = all.filter(
      (a) => dayNumber(a.timestamp) > end - 7 && dayNumber(a.timestamp) <= end,
    );
    return {
      ...summary(rows),
      days: new Set(rows.map((a) => dayNumber(a.timestamp))).size,
    };
  };
  return { skills, plan, current: week(day), previous: week(day - 7) };
}
