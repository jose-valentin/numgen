import { levelAt, streaks, type Progress } from "../core/progress";
import { collection, type Badge } from "../core/rewards";
type Rule =
  | { box: string }
  | { achievement: Badge }
  | number
  | { days: number }
  | { daily: number };
export type Mode =
  "static" | "pulse" | "rgb" | "wave" | "felt" | "block" | "arcade" | "steel";
function color(
  bg: string,
  surface: string,
  text: string,
  muted: string,
  accent: string,
  rule: Rule = 1,
  mode: Mode = "static",
  light = false,
) {
  return {
    bg,
    surface,
    text,
    muted,
    accent,
    rule,
    mode,
    light,
    onAccent: contrast(accent),
    correct: accent,
    wrong: light ? "#ac1d36" : "#ff9096",
  };
}
export function contrast(hex: string) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 152
    ? "#101317"
    : "#ffffff";
}
export const themes: Record<string, ReturnType<typeof color>> = {
  Steel: color(
    "#1d232b",
    "#485362",
    "#f6f8ff",
    "#c0ccd8",
    "#d1e4ed",
    2,
    "steel",
  ),
  "Arcade Current": color(
    "#100e2a",
    "#31245a",
    "#fff9de",
    "#dfd3f9",
    "#ffcc60",
    { achievement: "Perfect ten" },
    "arcade",
  ),
  "Mint terminal": color(
    "#061611",
    "#10342c",
    "#d4ffdf",
    "#8cd3ad",
    "#6ff2ae",
    { box: "Mint terminal" },
  ),
  Newsprint: color(
    "#efe9d9",
    "#e0d8c5",
    "#262420",
    "#645b4d",
    "#a13924",
    { box: "Newsprint" },
    "static",
    true,
  ),
  Apricot: color(
    "#fff2df",
    "#f6dec2",
    "#4c231c",
    "#8b5641",
    "#a83427",
    { box: "Apricot" },
    "static",
    true,
  ),
  Afterglow: color(
    "#231129",
    "#462141",
    "#ffebed",
    "#ddabbe",
    "#ff9677",
    { box: "Afterglow" },
    "pulse",
  ),
  "Midnight ink": color("#0c1a28", "#1b3444", "#ede5d2", "#a9c7c9", "#fac57c", {
    box: "Midnight ink",
  }),
  "Electric tide": color(
    "#051729",
    "#112e49",
    "#dcfffe",
    "#a1cbd9",
    "#76f8ee",
    { box: "Electric tide" },
    "arcade",
  ),
  Ink: color("#111315", "#202326", "#f4f5f1", "#abb0b2", "#c4fa77"),
  Paper: color(
    "#f7f4ed",
    "#eae6dc",
    "#232222",
    "#686359",
    "#384dc2",
    1,
    "static",
    true,
  ),
  Pine: color("#0d2421", "#193933", "#f5f7ee", "#acc7be", "#77ebcf"),
  Light: color(
    "#ffffff",
    "#edf0f5",
    "#14181e",
    "#5a6272",
    "#1851be",
    1,
    "static",
    true,
  ),
  AMOLED: color("#000000", "#161616", "#ffffff", "#aaaeb4", "#eeeeee"),
  Dusk: color("#221b36", "#372948", "#fff4fb", "#cbb4d9", "#ffab86", 2),
  Glacier: color("#102537", "#183953", "#ecfaff", "#a7c5d5", "#88e8fe", 2),
  Rose: color(
    "#fff2f5",
    "#f8dfe9",
    "#48182b",
    "#77465b",
    "#a01d52",
    3,
    "static",
    true,
  ),
  Terminal: color("#041308", "#092711", "#7dff86", "#8ebe92", "#55f975", 3),
  Solar: color("#002b36", "#073642", "#fdf6e3", "#a9c2c5", "#edbe51", 4),
  Latte: color(
    "#f6e8da",
    "#ead5bd",
    "#382a24",
    "#79583d",
    "#763a24",
    4,
    "static",
    true,
  ),
  Neon: color("#1b1130", "#302048", "#f8f3ff", "#bfb2d8", "#ee8cff", 5),
  Cobalt: color("#101e57", "#22347a", "#ffffff", "#b1c1ff", "#ffd068", 5),
  Fog: color(
    "#e5ebec",
    "#d2dbdf",
    "#1e3038",
    "#415d67",
    "#0d616d",
    6,
    "static",
    true,
  ),
  Contrast: color("#000000", "#252525", "#ffffff", "#eeeeee", "#ffff00"),
  Lilac: color(
    "#f2edff",
    "#e0d9f6",
    "#311f52",
    "#634c83",
    "#6237ad",
    7,
    "static",
    true,
  ),
  Ochre: color("#261d12", "#3c301f", "#fff5e4", "#d2bfa1", "#ffc366", 8),
  Lagoon: color("#071f29", "#123645", "#e8ffff", "#9ec2cd", "#68f7e2", {
    days: 7,
  }),
  Plum: color("#29162a", "#44233c", "#fff2fd", "#d6afcb", "#ffa8de", {
    days: 30,
  }),
  Sunrise: color(
    "#fff4d7",
    "#f9e6b7",
    "#3e2821",
    "#71553f",
    "#994018",
    { daily: 3 },
    "static",
    true,
  ),
  "Card Table": color(
    "#07392f",
    "#145240",
    "#fff7da",
    "#b0d8c8",
    "#ffce64",
    6,
    "felt",
  ),
  Blocky: color(
    "#28241f",
    "#514436",
    "#fffbeb",
    "#d6c8b7",
    "#a3dc69",
    8,
    "block",
  ),
  "Ice pulse": color(
    "#061322",
    "#0e2638",
    "#eefbff",
    "#a2bfd5",
    "#64e7ff",
    10,
    "pulse",
  ),
  "Ember pulse": color(
    "#220f0c",
    "#3a201c",
    "#ffefda",
    "#d3afa2",
    "#ff9563",
    { daily: 10 },
    "pulse",
  ),
  Spectrum: color(
    "#0c0c12",
    "#20202b",
    "#ffffff",
    "#bbbbca",
    "#95e3ff",
    14,
    "rgb",
  ),
  "Prism wave": color(
    "#080912",
    "#191a2a",
    "#ffffff",
    "#bebed4",
    "#ff9bcb",
    18,
    "wave",
  ),
  Aurora: color(
    "#071519",
    "#10282f",
    "#ffffff",
    "#a5c0cb",
    "#94ffda",
    { days: 100 },
    "wave",
  ),
};
export const accents: Record<string, Rule> = {
  "#99efbf": 1,
  "#ffb478": 2,
  "#94bcff": 3,
  "#ffa2ce": 4,
  "#b8a2ff": 5,
  "#feda65": 7,
  "#13705c": 1,
  "#ac254b": 3,
  "#4033ac": 4,
};
export const fonts: Record<string, Rule> = {
  System: 1,
  "space-grotesk": 1,
  "noto-serif": 1,
  "jetbrains-mono": 1,
  nunito: 1,
  caveat: 1,
  "press-start-2p": 6,
  silkscreen: 8,
  vt323: 2,
  orbitron: 5,
  teko: 4,
  rubik: 2,
  audiowide: 9,
  bungee: 10,
  lora: 3,
  quicksand: 3,
  righteous: 7,
  rajdhani: 4,
  "space-mono": { days: 7 },
  "permanent-marker": { daily: 3 },
  "concert-one": { days: 30 },
  oxanium: 12,
  fredoka: 5,
};
export const scenes: Record<string, Rule> = {
  Off: 1,
  Runner: 1,
  Boxing: 3,
  Dragon: 5,
  Fishing: { achievement: "First cast" },
  Campfire: { box: "Campfire" },
  "Blue orbit": { box: "Blue orbit" },
};
export const sounds = {
  clean: 1,
  silent: 1,
  card: 2,
  smoky: 4,
  bop: 7,
  block: 9,
};
export function requirement(rule: Rule, p: Progress) {
  if (typeof rule === "number")
    return levelAt(p.xp).level >= rule ? "" : "Level " + rule;
  if ("box" in rule)
    return collection(p).owned.includes(rule.box) ? "" : "Reward box";
  if ("achievement" in rule)
    return collection(p).badges.includes(rule.achievement)
      ? ""
      : rule.achievement;
  if ("days" in rule)
    return streaks(p.days, 0).longest >= rule.days
      ? ""
      : rule.days + "-day streak";
  return p.daily >= rule.daily ? "" : rule.daily + " daily challenges";
}
export function available(p: Progress) {
  const entries: [string, Rule][] = [
    ...Object.entries(themes).map(([k, v]): [string, Rule] => [k, v.rule]),
    ...Object.entries(fonts),
    ...Object.entries(accents),
    ...Object.entries(scenes),
    ...Object.entries(sounds),
  ];
  return entries.filter(([, rule]) => !requirement(rule, p)).map(([k]) => k);
}
