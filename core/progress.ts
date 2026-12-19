export type Progress = {
  collection?: import("./rewards").Collection;
  xp: number;
  longestRun?: number;
  days: number[];
  daily: number;
  bests: Record<string, number>;
  pending: string[];
};
export const initial: Progress = {
  xp: 0,
  days: [],
  daily: 0,
  bests: {},
  pending: [],
};
export function dayNumber(time: number) {
  const d = new Date(time);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export function streaks(days: number[], today: number) {
  let previous = -Infinity,
    current = 0,
    longest = 0;
  for (const day of days) {
    current = day === previous + 1 ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = day;
  }
  return { current: today - previous > 1 ? 0 : current, longest };
}
export function answerXP(op: string, x: number, y: number, ms: number) {
  const magnitude = Math.max(Math.abs(x), Math.abs(y));
  const difficulty =
    (op === "×" || op === "÷" ? 2 : 0) +
    Math.min(5, Math.floor(Math.log10(1 + magnitude)));
  return 5 + difficulty + Math.max(0, 4 - Math.floor(ms / 1000));
}
export function levelAt(xp: number) {
  const level = Math.floor((Math.sqrt(25 + xp / 5) - 5) / 2) + 1;
  const threshold = (n: number) => 20 * (n - 1) * (n + 4);
  const base = threshold(level),
    next = threshold(level + 1);
  return { level, next, fraction: (xp - base) / (next - base) };
}
export function award(
  p: Progress,
  base: number,
  key: string,
  score: number,
  day: number,
  daily = false,
  qualifies = true,
) {
  const first = qualifies && !p.days.includes(day);
  const days = first ? [...p.days, day].sort((a, b) => a - b) : p.days;
  const record = score > 0 && score > (p.bests[key] ?? 0);
  const bonus = record && p.bests[key] !== undefined ? 20 : 0;
  const streak = streaks(days, day).current;
  const earned =
    base +
    bonus +
    (first && base > 0 ? Math.min(10, streak - 1) * 5 : 0) +
    (daily ? 50 : 0);
  const progress: Progress = {
    ...p,
    days,
    xp: p.xp + earned,
    daily: p.daily + Number(daily),
    bests: record ? { ...p.bests, [key]: score } : p.bests,
  };
  return {
    progress,
    earned,
    record: bonus > 0,
    levelUp: levelAt(progress.xp).level > levelAt(p.xp).level,
  };
}
