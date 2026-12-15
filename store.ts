import { create } from "zustand";
import { defaults, type Settings } from "./core/game";
export const useGame = create<{
  settings: Settings;
  patch: (p: Partial<Settings>) => void;
}>((set) => ({
  settings: defaults,
  patch: (p) => set((state) => ({ settings: { ...state.settings, ...p } })),
}));
function palette(
  bg: string,
  surface: string,
  text: string,
  muted: string,
  accent: string,
  onAccent: string,
  wrong: string,
) {
  return { bg, surface, text, muted, accent, onAccent, wrong, correct: accent };
}
export const themes = {
  Ink: palette(
    "#111315",
    "#202326",
    "#f4f5f1",
    "#abb0b2",
    "#c4fa77",
    "#172210",
    "#ff8982",
  ),
  Paper: palette(
    "#f7f4ed",
    "#eae6dc",
    "#232222",
    "#686359",
    "#384dc2",
    "#ffffff",
    "#b72222",
  ),
  Pine: palette(
    "#0d2421",
    "#193933",
    "#f5f7ee",
    "#acc7be",
    "#77ebcf",
    "#092924",
    "#ffa596",
  ),
};
