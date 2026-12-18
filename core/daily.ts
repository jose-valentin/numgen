import { generate, defaults, ops } from "./game.ts";
import { dayNumber } from "./progress.ts";
import type { Round } from "./history.ts";
export const dailyCount = 20;
export function dailySet(day: number) {
  let seed = (day ^ 0x6a09e667) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const bag = Array.from({ length: dailyCount }, (_, i) => ops[i % 4]);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  const seen = new Set<string>();
  return bag.map((op) => {
    const max = op === "×" || op === "÷" ? 12 : 60;
    const next = () =>
      generate(
        {
          ...defaults,
          enabled: [op],
          ranges: { ...defaults.ranges, [op]: [2, max, 2, max] },
        },
        random,
      );
    let q = next();
    while (seen.has(JSON.stringify([op, q.x, q.y]))) q = next();
    seen.add(JSON.stringify([op, q.x, q.y]));
    return q;
  });
}
export function dailyDone(rounds: Round[], day: number) {
  return rounds.some(
    (r) =>
      r.mode === "daily" &&
      dayNumber(r.started) === day &&
      JSON.parse(r.settings).status === "complete",
  );
}
