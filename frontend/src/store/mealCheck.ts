import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useUser } from "./user";
import type { AgeBand, BloodType, MealGoal } from "../rooted/mealCheck";

/** Meal check settings and saved meals, per profile, on this device only. Blood type and age band never leave it. */
export interface SavedMeal { id: string; name: string; ingredients: string; at: number }
export interface MealProfile { blood: BloodType | null; age: AgeBand | null; goals: MealGoal[] }
const BLANK: MealProfile = { blood: null, age: null, goals: [] };

interface State {
  profiles: Record<string, MealProfile>;
  meals: Record<string, SavedMeal[]>;
  setProfile(patch: Partial<MealProfile>): void;
  saveMeal(name: string, ingredients: string): void;
  removeMeal(id: string): void;
}
const pid = () => useUser.getState().activeProfileId ?? "guest";

export const useMealCheck = create<State>()(
  persist(
    (set, get) => ({
      profiles: {},
      meals: {},
      setProfile(patch) {
        const p = pid();
        set({ profiles: { ...get().profiles, [p]: { ...BLANK, ...(get().profiles[p] ?? {}), ...patch } } });
      },
      saveMeal(name, ingredients) {
        const p = pid();
        const mine = (get().meals[p] ?? []).filter((m) => m.name.toLowerCase() !== name.trim().toLowerCase());
        set({ meals: { ...get().meals, [p]: [{ id: `meal-${Date.now().toString(36)}`, name: name.trim(), ingredients, at: Date.now() }, ...mine].slice(0, 40) } });
      },
      removeMeal(id) {
        const p = pid();
        set({ meals: { ...get().meals, [p]: (get().meals[p] ?? []).filter((m) => m.id !== id) } });
      },
    }),
    { name: "rooted-mealcheck", version: 1 },
  ),
);
const NONE: SavedMeal[] = [];
export function useMealProfile(): MealProfile {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  const v = useMealCheck((s) => s.profiles[p]);
  return v ?? BLANK;
}
export function useSavedMeals(): SavedMeal[] {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useMealCheck((s) => s.meals[p] ?? NONE);
}
