import type { Progress } from "./progress.ts";

export const prizes = [
  { name: "Mint terminal", kind: "Theme", tier: "Common" },
  { name: "Newsprint", kind: "Theme", tier: "Common" },
  { name: "Apricot", kind: "Theme", tier: "Common" },
  { name: "Afterglow", kind: "Theme", tier: "Common" },
  { name: "Midnight ink", kind: "Theme", tier: "Rare" },
  { name: "Campfire", kind: "Animation", tier: "Rare" },
  { name: "Blue orbit", kind: "Animation", tier: "Epic" },
  { name: "Electric tide", kind: "Theme", tier: "Epic" },
] as const;
export const goals = {
  "First cast": "5 correct in one session · Fishing",
  "Perfect ten": "100% on 10+ attempts · Arcade current",
  "Quick hands": "10+ attempts, 90%+, under 2 s average",
  "New heights": "Beat a personal best",
  "Daily ritual": "Complete 3 daily challenges",
  "Second wind": "Survive 60 s in Infinite Run",
  "Fresh start": "Finish Review with at least 9 correct",
};
export type Badge = keyof typeof goals;
export type Collection = { boxes: number; owned: string[]; badges: Badge[] };
export function collection(p: Progress): Collection {
  return p.collection ?? { boxes: 1, owned: [], badges: [] };
}
export function validCollection(c: Collection) {
  return (
    c &&
    Number.isInteger(c.boxes) &&
    c.boxes >= 0 &&
    Array.isArray(c.owned) &&
    c.boxes + c.owned.length <= prizes.length &&
    new Set(c.owned).size === c.owned.length &&
    c.owned.every((n) => prizes.some((x) => x.name === n)) &&
    Array.isArray(c.badges) &&
    c.badges.every((n) => Object.hasOwn(goals, n)) &&
    new Set(c.badges).size === c.badges.length
  );
}
export function openBox(p: Progress, random = Math.random) {
  const c = collection(p);
  const pool = prizes.filter((i) => !c.owned.includes(i.name));
  if (!pool.length || c.boxes < 1) return null;
  const weight = { Common: 6, Rare: 3, Epic: 1 };
  let n = random() * pool.reduce((t, i) => t + weight[i.tier], 0);
  const prize =
    pool.find((i) => (n -= weight[i.tier]) < 0) ?? pool[pool.length - 1];
  return {
    prize,
    progress: {
      ...p,
      collection: { ...c, boxes: c.boxes - 1, owned: [...c.owned, prize.name] },
    },
  };
}
type Result = {
  total: number;
  correct: number;
  average: number;
  mode: string;
  record: boolean;
  levelUp: boolean;
  complete: boolean;
  survival: number;
};
export function rewards(p: Progress, r: Result, random = Math.random) {
  const c = collection(p);
  const eligible = r.complete && r.mode !== "daily-practice" && r.total > 0;
  const fast =
    r.total >= 10 &&
    r.correct / r.total >= 0.9 &&
    r.average > 0 &&
    r.average < 2000;
  const earned: Record<Badge, boolean> = {
    "First cast": r.correct >= 5,
    "Perfect ten": r.total >= 10 && r.total === r.correct,
    "Quick hands": fast,
    "New heights": r.record,
    "Daily ritual": p.daily >= 3,
    "Second wind": r.survival >= 60,
    "Fresh start": r.mode === "review" && r.correct >= 9,
  };
  const badges = eligible
    ? (Object.keys(earned) as Badge[]).filter(
        (b) => earned[b] && !c.badges.includes(b),
      )
    : [];
  const chance = r.record && fast ? 0.7 : r.record ? 0.5 : fast ? 0.35 : 0;
  const win =
    r.levelUp ||
    badges.length > 0 ||
    (eligible && chance > 0 && random() < chance);
  const box = win && c.boxes + c.owned.length < prizes.length;
  return {
    badges,
    box,
    progress: {
      ...p,
      collection: {
        ...c,
        boxes: c.boxes + Number(box),
        badges: [...c.badges, ...badges],
      },
    },
  };
}
