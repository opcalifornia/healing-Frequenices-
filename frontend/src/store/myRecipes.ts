import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useUser } from "./user";
import type { Recipe } from "../rooted/recipes";

/** Recipes a person has added themselves, per profile, on this device. */
interface State {
  mine: Record<string, Recipe[]>;
  save(r: Recipe): void;
  remove(id: string): void;
}
const pid = () => useUser.getState().activeProfileId ?? "guest";

export const useMyRecipeStore = create<State>()(
  persist(
    (set, get) => ({
      mine: {},
      save(r) {
        const p = pid();
        set({ mine: { ...get().mine, [p]: [r, ...(get().mine[p] ?? []).filter((x) => x.id !== r.id)].slice(0, 200) } });
      },
      remove(id) {
        const p = pid();
        set({ mine: { ...get().mine, [p]: (get().mine[p] ?? []).filter((x) => x.id !== id) } });
      },
    }),
    { name: "rooted-myrecipes", version: 1 },
  ),
);

const NONE: Recipe[] = [];
export function useMyRecipes(): Recipe[] {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useMyRecipeStore((s) => s.mine[p]) ?? NONE;
}
/** For code outside React (looking a planned recipe up by id). */
export const myRecipesNow = (): Recipe[] => useMyRecipeStore.getState().mine[pid()] ?? NONE;
