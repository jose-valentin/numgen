import { create } from "zustand";
import { defaults, type Settings } from "./core/game";
export const useGame = create<{
  settings: Settings;
  patch: (p: Partial<Settings>) => void;
}>((set) => ({
  settings: defaults,
  patch: (p) => set((state) => ({ settings: { ...state.settings, ...p } })),
}));
export { themes } from "./appearance/catalog";
