import { generate, type Settings } from "./game.ts";

export const startingTime = 30000;
export const milestones = [60, 180, 300, 600];
export const initialRun = {
  pace: 2200,
  chain: 0,
  difficulty: 0.28,
  delta: 0,
  multiplier: 1,
};
type Question = ReturnType<typeof generate>;
type Pace = typeof initialRun;

// Estimate effort from the operands, including the quotient for division.
function effort(q: Question) {
  const digits = (n: number) => String(Math.abs(n)).length;
  const size =
    q.op === "÷" ? digits(q.y) + digits(q.answer) : digits(q.x) + digits(q.y);
  return (
    1 +
    Math.min(1, (size - 2) * 0.15) +
    (q.op === "×" || q.op === "÷" ? 0.25 : 0)
  );
}

// Keep the chosen operations and lower bounds. Gradually open up the upper bounds.
export function challenge(
  s: Settings,
  difficulty: number,
  random = Math.random,
) {
  const ranges = { ...s.ranges };
  for (const op of s.enabled) {
    const [a, b, c, d] = ranges[op];
    const scale =
      op === "+" || op === "−" ? difficulty : difficulty * difficulty;
    const first = Math.max(
      a,
      op === "÷" ? 1 : op === "−" && !s.negatives ? c : a,
    );
    ranges[op] = [
      a,
      first + Math.round((b - first) * scale),
      c,
      c + Math.round((d - c) * scale),
    ];
  }
  return generate({ ...s, ranges }, random);
}
const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));
export function advance(
  p: Pace,
  q: Question,
  right: boolean,
  ms: number,
  remaining: number,
  elapsed: number,
  retried = false,
): Pace {
  if (!right)
    return {
      ...p,
      chain: 0,
      multiplier: 1,
      delta: -Math.min(remaining, 1500),
      difficulty: Math.max(0.12, p.difficulty - 0.1),
    };
  const weight = effort(q);
  const chain = p.chain + 1;
  // Limit how much a single unusually slow solve can change the next award.
  const sample = clamp(ms / weight, p.pace * 0.5, p.pace * 1.65);
  const pace = retried ? p.pace : clamp(0.8 * p.pace + 0.2 * sample, 350, 6500);
  const pressure = Math.min(0.32, elapsed / 1200000);
  const reserve = clamp(1 + (18000 - remaining) / 30000 - pressure, 0.12, 1.55);
  const bonus = Math.round(pace * weight * reserve * (retried ? 0.55 : 1));
  const delta = Math.min(60000 - remaining, clamp(bonus, 100, 8500));
  const step =
    remaining < 9000
      ? -0.06
      : ms < 1.15 * p.pace * weight && chain >= 3
        ? 0.04
        : ms > 1.6 * p.pace * weight
          ? -0.04
          : 0;
  return {
    pace,
    chain,
    delta,
    difficulty: clamp(p.difficulty + step, 0.12, 1),
    multiplier: 1 + Math.min(3, Math.floor(chain / 5)),
  };
}
export function clockText(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}
