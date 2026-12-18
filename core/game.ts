export const ops = ["+", "−", "×", "÷"] as const;
export type Op = (typeof ops)[number];
export type Range = [number, number, number, number];
export type Settings = {
  audio: {
    pack: "clean" | "silent" | "card" | "smoky" | "bop" | "block";
    shuffle: boolean;
    track: number;
    master: number;
    effects: number;
    music: number;
    intensity: number;
    effectsOn: boolean;
    musicOn: boolean;
    pressure: boolean;
    mix: boolean;
    haptic: boolean;
  };
  activePreset: string;
  retryWrong: boolean;
  discreet: boolean;
  problemSize?: number;
  problemPosition?:
    "Center" | "Top left" | "Top right" | "Bottom left" | "Bottom right";
  book?: number;
  backdrop: "Blank" | "Reading" | "Animation";
  goal: number;
  minimum: number;
  side: "Left" | "Right";
  small: 10 | 13 | 16;
  infinite?: boolean;
  fixed: boolean;
  count: number;
  presets: {
    name: string;
    setup: Pick<
      Settings,
      | "seconds"
      | "infinite"
      | "fixed"
      | "count"
      | "typed"
      | "enabled"
      | "negatives"
      | "ranges"
    >;
  }[];
  seconds: number;
  typed: boolean;
  negatives: boolean;
  enabled: Op[];
  ranges: Record<Op, Range>;
  scene: string;
  theme: string;
  font: string;
  accent: string;
  reduce: boolean;
  rgbSpeed: number;
  pulseSpeed: number;
  progress: import("./progress").Progress;
};
export const defaults: Settings = {
  audio: {
    pack: "clean",
    shuffle: true,
    track: 0,
    master: 65,
    effects: 75,
    music: 50,
    intensity: 100,
    effectsOn: true,
    musicOn: true,
    pressure: true,
    mix: true,
    haptic: true,
  },
  activePreset: "",
  retryWrong: false,
  discreet: false,
  backdrop: "Blank",
  goal: 50,
  minimum: 1,
  side: "Right",
  small: 13,
  fixed: false,
  count: 10,
  presets: [],
  seconds: 60,
  typed: false,
  negatives: false,
  enabled: [...ops],
  scene: "Off",
  theme: "Ink",
  font: "System",
  accent: "",
  reduce: false,
  rgbSpeed: 1,
  pulseSpeed: 1,
  progress: { xp: 0, days: [], daily: 0, bests: {}, pending: [] },
  ranges: {
    "+": [0, 100, 0, 100],
    "−": [0, 100, 0, 100],
    "×": [0, 100, 0, 100],
    "÷": [1, 100, 0, 100],
  },
};
export function issue(s: Settings, op: Op) {
  const [a, b, c, d] = s.ranges[op];
  if (![a, b, c, d].every((n) => Number.isInteger(n) && n >= 0 && n <= 9999))
    return "Use whole numbers from 0 to 9999.";
  if (a > b || c > d) return "Minimum must be at most the maximum.";
  if (op === "÷" && b === 0) return "Include at least one nonzero divisor.";
  if (op === "−" && !s.negatives && b < c)
    return "Increase the first maximum or allow negatives.";
}
export function generate(s: Settings, random = Math.random) {
  const int = (lo: number, hi: number) =>
    lo + Math.floor(random() * (hi - lo + 1));
  const op = s.enabled[int(0, s.enabled.length - 1)];
  if (!op || issue(s, op)) throw Error("Invalid operation or range");
  const [a, b, c, d] = s.ranges[op];
  const positive = op === "−" && !s.negatives;
  let x = int(positive ? Math.max(a, c) : op === "÷" ? Math.max(a, 1) : a, b);
  let y = int(c, positive ? Math.min(d, x) : d);
  const answer =
    op === "+" ? x + y : op === "−" ? x - y : op === "×" ? x * y : y;
  if (op === "÷") [x, y] = [x * y, x];
  const digits = String(Math.abs(answer)).split("");
  const k = Math.max(0, digits.length - 2);
  if (digits.length > 1)
    [digits[k], digits[k + 1]] = [digits[k + 1], digits[k]];
  const pool = [
    answer - 1,
    answer + 1,
    answer - 10,
    answer + 10,
    Number(digits.join("")) * Math.sign(answer),
    x + y,
    x - y,
    answer + 2,
    answer - 2,
  ];
  const unique = [
    ...new Set(pool.filter((n) => n !== answer && (n >= 0 || answer < 0))),
  ];
  function shuffle(list: number[]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = int(0, i);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  return {
    x,
    y,
    op,
    answer,
    choices: shuffle([answer, ...shuffle(unique).slice(0, 3)]),
  };
}
export const scoreAfter = (score: number, correct: boolean) =>
  score + (correct ? 1 : -0.25);
export function verdict(input: string, answer: number) {
  if (input === String(answer)) return "right";
  if (input === "-" || input === "") return "wait";
  return input.replace("-", "").length >= String(Math.abs(answer)).length
    ? "wrong"
    : "wait";
}
