import { generate, ops, type Op, type Settings } from "./game.ts";
import { group, summary, fact, type Answer } from "./history.ts";

export const adaptiveCount = 20;
export function rating(history: Answer[], op: Op) {
  const recent = history.filter((q) => q.operation === op).slice(-100);
  let level = 2;
  // Use complete blocks so each batch changes a rating at most once.
  const all = history.filter((q) => q.operation === op);
  for (let i = 0; i + 5 <= all.length; i += 5) {
    const batch = summary(all.slice(Math.max(0, i - 15), i + 5));
    level = Math.min(
      10,
      Math.max(
        1,
        level + (batch.accuracy > 85 ? 1 : batch.accuracy < 85 ? -1 : 0),
      ),
    );
  }
  return { level, ...summary(recent) };
}
export function adaptiveSet(
  s: Settings,
  history: Answer[],
  random = Math.random,
) {
  const ratings = Object.fromEntries(
    ops.map((op) => [op, rating(history, op)]),
  ) as Record<Op, ReturnType<typeof rating>>;
  const used = new Set<string>();
  let seconds = 0;
  const pools = s.enabled.map((op) => {
    const { level, ms } = ratings[op];
    const max = op === "+" || op === "−" ? 10 * level : 4 + level * 2;
    const eligible = history.filter(
      (q) =>
        q.operation === op &&
        q.x >= 0 &&
        q.y >= 0 &&
        (op === "÷"
          ? q.y > 0 && q.y <= max && q.x / q.y <= max
          : q.x <= max && q.y <= max) &&
        (op !== "−" || q.x >= q.y || s.negatives),
    );
    const facts = Array.from(group(eligible, fact), ([key, answers]) => {
      const stats = summary(answers.slice(-10));
      const weight =
        1 +
        (6 * stats.miss) / stats.n +
        Math.min(4, stats.ms / Math.max(ms, 500));
      return { key, weight, q: answers[0] };
    });
    return { op, level, max, facts };
  });
  const questions = Array.from({ length: adaptiveCount }, (_, index) => {
    const { op, level, max, facts } = pools[index % pools.length];
    seconds += (s.typed ? 11 : 9) - level * 0.45;
    const options = facts.filter((item) => !used.has(item.key));
    let ranges: Settings["ranges"][Op] = [1, max, 1, max];
    if (options.length && random() < 0.55) {
      // Alternate weighted review with familiar facts and fresh problems.
      const review = random() < 0.8;
      const weight = (n: number) => (review ? n : 1 / n);
      let ticket =
        random() * options.reduce((sum, item) => sum + weight(item.weight), 0);
      const { q, key } =
        options.find((item) => (ticket -= weight(item.weight)) <= 0) ??
        options[0];
      used.add(key);
      const x = op === "÷" ? q.y : q.x,
        y = op === "÷" ? q.x / q.y : q.y;
      ranges = [x, x, y, y];
    }
    const question = generate(
      { ...s, enabled: [op], ranges: { ...s.ranges, [op]: ranges } },
      random,
    );
    used.add(fact({ operation: op, x: question.x, y: question.y } as Answer));
    return question;
  });
  return { questions, seconds: Math.round(seconds), ratings };
}
