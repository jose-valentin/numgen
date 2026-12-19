import type { Op } from "./game.ts";
export const topics = {
  fractions: [
    "Fractions",
    "1/2 + 1/4 = 3/4",
    "Use a common denominator. Rewrite 1/2 as 2/4, then add the numerators.",
  ],
  decimals: [
    "Decimals",
    "3.5 − 0.75 = 2.75",
    "Line up the decimal points. Treat 3.5 as 3.50 and subtract in hundredths.",
  ],
  percent: [
    "Percentages",
    "15% of 80 = 12",
    "Find 10% by dividing by ten. Add half of that for another 5%.",
  ],
  discounts: [
    "Discounts",
    "20% off 60 = 48",
    "Find the amount saved, then subtract it from the price. Here you save 12.",
  ],
  powers: [
    "Powers",
    "12² = 144",
    "Square a number by multiplying it by itself. For 12², add 12 × 10 and 12 × 2.",
  ],
  roots: [
    "Square roots",
    "√169 = 13",
    "Find the positive number that squares to the value. Here 13 × 13 = 169.",
  ],
  signed: [
    "Negative numbers",
    "−8 − (−3) = −5",
    "Subtracting a negative means adding its positive counterpart. Start at −8 and move right 3.",
  ],
  order: [
    "Mixed expressions",
    "6 + 3 × 4 = 18",
    "Do parentheses first, then multiplication before addition. Here 3 × 4 is 12.",
  ],
  missing: [
    "Missing numbers",
    "□ × 7 = 42",
    "Undo multiplication with division. Divide 42 by 7 to recover 6.",
  ],
} as const;
export type Topic = keyof typeof topics;
export const units = Object.keys(topics) as Topic[];
export type Course = Topic | "mix";
export function title(id: Course) {
  return id === "mix" ? "Mixed practice" : topics[id][0];
}
export type Detail = {
  topic: Topic;
  prompt: string;
  solution: string;
  labels: string[];
  why: string;
};
export type Question = {
  op: Op;
  x: number;
  y: number;
  answer: number;
  choices: number[];
  detail?: Detail;
};
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
function format(n: number, d: number, fraction: boolean) {
  if (!fraction) return String(n / d);
  const k = gcd(Math.abs(n), d);
  return d === k ? String(n / k) : n / k + "/" + d / k;
}
export function parseAnswer(text: string) {
  if (text.length > 12 || !/^[-]?(?:\d+(?:\.\d+)?|\.\d+|\d+\/\d+)$/.test(text))
    return null;
  const [a, b = "1"] = text.split("/");
  if (+b === 0) return null;
  return +a / +b;
}
export function editAnswer(old: string, key: string) {
  if (key === "⌫") return old.slice(0, -1);
  if (key === "±") return old.startsWith("-") ? old.slice(1) : "-" + old;
  if (old.length >= 12) return old;
  if (key === "." && !/[./]/.test(old))
    return old + (old === "" || old === "-" ? "0." : ".");
  if (key === "/" && /^-?\d+$/.test(old)) return old + "/";
  return /^\d$/.test(key) ? old + key : old;
}
export function makeAdvanced(topic: Topic, random = Math.random): Question {
  const int = (a: number, b: number) => a + Math.floor(random() * (b - a + 1));
  const pick = <T>(xs: T[]) => xs[int(0, xs.length - 1)];
  let op: Op = "+",
    x = int(2, 12),
    y = int(2, 9),
    n = 0,
    d = 1,
    prompt = "",
    why = "",
    step = 1;
  switch (topic) {
    case "fractions": {
      d = pick([4, 6, 8, 10, 12]);
      x = int(1, d / 2 - 1);
      y = int(1, d - 1);
      op = 2 * x > y && random() < 0.5 ? "−" : "+";
      n = 2 * x + (op === "+" ? y : -y);
      prompt = x + "/" + d / 2 + " " + op + " " + y + "/" + d;
      why =
        "Rewrite " +
        x +
        "/" +
        d / 2 +
        " as " +
        2 * x +
        "/" +
        d +
        ". Keep " +
        d +
        " as the denominator.";
      break;
    }
    case "decimals": {
      d = 100;
      x = int(11, 99) * 10;
      y = int(1, x - 1);
      op = pick<Op>(["+", "−"]);
      n = x + (op === "+" ? y : -y);
      step = pick([1, 10, 100]);
      prompt = x / 100 + " " + op + " " + y / 100;
      why =
        "Work in hundredths. " +
        x +
        " " +
        op +
        " " +
        y +
        " = " +
        n +
        ". Divide by 100.";
      break;
    }
    case "percent":
    case "discounts": {
      op = "×";
      x = pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75]);
      y = 20 * int(2, 25);
      const saved = (x * y) / 100;
      n = topic === "percent" ? saved : y - saved;
      prompt = x + (topic === "percent" ? "% of " : "% off ") + y;
      why =
        y +
        " × " +
        x +
        " ÷ 100 = " +
        saved +
        (topic === "discounts"
          ? ". Subtract " + saved + " from " + y + "."
          : ".");
      step = pick([1, 2, 5, 10]);
      break;
    }
    case "powers": {
      op = "×";
      y = random() < 0.75 ? 2 : 3;
      x = int(2, y === 2 ? 25 : 10);
      n = x ** y;
      prompt = x + (y === 2 ? "²" : "³");
      why = Array(y).fill(x).join(" × ") + " = " + n;
      step = x;
      break;
    }
    case "roots": {
      op = "÷";
      n = int(2, 30);
      x = n * n;
      y = n;
      prompt = "√" + x;
      why = n + " × " + n + " = " + x;
      break;
    }
    case "signed": {
      x = -int(1, 30);
      y = int(1, 30) * pick([1, -1]);
      op = pick<Op>(["+", "−"]);
      const move = op === "+" ? y : -y;
      n = x + move;
      prompt = "−" + -x + " " + op + " " + (y < 0 ? "(−" + -y + ")" : y);
      why =
        "From " +
        x +
        ", move " +
        Math.abs(move) +
        (move > 0 ? " right." : " left.");
      break;
    }
    case "order": {
      const z = int(2, 10),
        bracket = random() < 0.5;
      op = "×";
      prompt = bracket
        ? "(" + x + " + " + y + ") × " + z
        : x + " + " + y + " × " + z;
      n = bracket ? (x + y) * z : x + y * z;
      why = bracket
        ? "Add first, then multiply " + (x + y) + " by " + z + "."
        : "Multiply first, then add " + x + " to " + y * z + ".";
      break;
    }
    case "missing": {
      op = pick<Op>(["+", "×"]);
      n = x;
      const total = op === "+" ? x + y : x * y;
      prompt = "□ " + op + " " + y + " = " + total;
      why = total + (op === "+" ? " − " : " ÷ ") + y + " = " + x;
      break;
    }
  }
  const values = [n];
  for (const offset of [1, -1, 2, -2, 3, -3]) {
    const v = n + step * offset;
    if (v >= 0 || topic === "signed") values.push(v);
    if (values.length === 4) break;
  }
  for (let i = 3; i > 0; i--) {
    const j = int(0, i);
    [values[i], values[j]] = [values[j], values[i]];
  }
  const display = (v: number) => format(v, d, topic === "fractions");
  return {
    op,
    x,
    y,
    answer: n / d,
    choices: values.map((v) => v / d),
    detail: {
      topic,
      prompt,
      solution: display(n),
      labels: values.map(display),
      why,
    },
  };
}
export function advancedSet(course: Course, random = Math.random) {
  let bag: Topic[] = [];
  const seen = new Set<string>();
  return Array.from({ length: 12 }, () => {
    if (!bag.length) bag = [...units];
    const t =
      course === "mix"
        ? bag.splice(Math.floor(random() * bag.length), 1)[0]
        : course;
    let q = makeAdvanced(t, random);
    for (let i = 0; i < 40 && seen.has(q.detail!.prompt); i++)
      q = makeAdvanced(t, random);
    seen.add(q.detail!.prompt);
    return q;
  });
}
