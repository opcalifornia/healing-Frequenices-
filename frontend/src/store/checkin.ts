import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useUser } from "./user";
import { todayKey } from "./nourish";
import type { HealthDay } from "../rooted/healthImport";

/**
 * The daily check-in (energy and how last night's sleep felt; mood lives in the support store), body data brought in
 * from Apple Health or typed by hand, and what the Today plan showed and what was swapped away. Per profile, on this
 * device only. Nothing here is sent anywhere.
 */
export type Level = 1 | 2 | 3 | 4 | 5;
export interface DayCheck {
  energy?: Level;
  sleep?: Level;
  /** Typed by hand. Wins over imported values for the same day. */
  sleepHours?: number;
  steps?: number;
}
export interface HealthMeta {
  source: "Apple Health file" | "Apple Health";
  at: number;
  days: number;
  from: string;
  to: string;
}

export interface SleepPrefs { need: number; wake: string; bed: string }
export const DEFAULT_SLEEP: SleepPrefs = { need: 8, wake: "07:00", bed: "23:00" };

interface State {
  days: Record<string, Record<string, DayCheck>>;
  health: Record<string, Record<string, HealthDay>>;
  healthMeta: Record<string, HealthMeta>;
  shown: Record<string, Record<string, string[]>>;
  swaps: Record<string, Record<string, number>>;
  swappedToday: Record<string, { day: string; ids: string[] }>;
  /** Sleep need and usual wake and bed times, per profile. */
  sleepPrefs?: Record<string, SleepPrefs>;
  setSleepPrefs(patch: Partial<SleepPrefs>): void;
  setCheck(patch: DayCheck, day?: string): void;
  mergeHealth(days: Record<string, HealthDay>, source: HealthMeta["source"]): void;
  clearHealth(): void;
  markShown(ids: string[]): void;
  swap(id: string): void;
}

const pid = () => useUser.getState().activeProfileId ?? "guest";
const KEEP = 730;
const trim = <T,>(o: Record<string, T>, n = KEEP): Record<string, T> => {
  const keys = Object.keys(o).sort();
  return keys.length <= n ? o : Object.fromEntries(keys.slice(-n).map((k) => [k, o[k]]));
};

export const useCheckin = create<State>()(
  persist(
    (set, get) => ({
      days: {},
      health: {},
      healthMeta: {},
      shown: {},
      swaps: {},
      swappedToday: {},
      setSleepPrefs(patch) {
        const p = pid();
        set({ sleepPrefs: { ...(get().sleepPrefs ?? {}), [p]: { ...DEFAULT_SLEEP, ...(get().sleepPrefs?.[p] ?? {}), ...patch } } });
      },
      setCheck(patch, day = todayKey()) {
        const p = pid();
        const mine = get().days[p] ?? {};
        const next = { ...mine[day], ...patch };
        for (const k of Object.keys(next) as Array<keyof DayCheck>) if (next[k] === undefined) delete next[k];
        set({ days: { ...get().days, [p]: trim({ ...mine, [day]: next }) } });
      },
      mergeHealth(days, source) {
        const p = pid();
        const merged = trim({ ...(get().health[p] ?? {}), ...days });
        const keys = Object.keys(merged).sort();
        if (!keys.length) return;
        set({
          health: { ...get().health, [p]: merged },
          healthMeta: { ...get().healthMeta, [p]: { source, at: Date.now(), days: keys.length, from: keys[0], to: keys[keys.length - 1] } },
        });
      },
      clearHealth() {
        const p = pid();
        const { [p]: _h, ...health } = get().health;
        const { [p]: _m, ...healthMeta } = get().healthMeta;
        set({ health, healthMeta });
      },
      markShown(ids) {
        const p = pid();
        const day = todayKey();
        const mine = get().shown[p] ?? {};
        const have = mine[day] ?? [];
        const add = ids.filter((i) => !have.includes(i));
        if (!add.length) return;
        set({ shown: { ...get().shown, [p]: trim({ ...mine, [day]: [...have, ...add] }, 30) } });
      },
      swap(id) {
        const p = pid();
        const day = todayKey();
        const cur = get().swappedToday[p];
        const ids = cur?.day === day ? cur.ids : [];
        if (ids.includes(id)) return;
        const mine = get().swaps[p] ?? {};
        set({
          swappedToday: { ...get().swappedToday, [p]: { day, ids: [...ids, id] } },
          swaps: { ...get().swaps, [p]: { ...mine, [id]: (mine[id] ?? 0) + 1 } },
        });
      },
    }),
    { name: "rooted-checkin", version: 1 },
  ),
);

const NONE = {};
const NO_IDS: string[] = [];
export function useChecks(): Record<string, DayCheck> {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useCheckin((s) => s.days[p]) ?? NONE;
}
export function useTodayCheck(): DayCheck {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useCheckin((s) => s.days[p]?.[todayKey()]) ?? NONE;
}
export function useHealthDays(): Record<string, HealthDay> {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useCheckin((s) => s.health[p]) ?? NONE;
}
export function useHealthMeta(): HealthMeta | undefined {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useCheckin((s) => s.healthMeta[p]);
}
export function useShownDays(): Record<string, string[]> {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useCheckin((s) => s.shown[p]) ?? NONE;
}
export function useSwaps(): Record<string, number> {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useCheckin((s) => s.swaps[p]) ?? NONE;
}
export function useSwappedToday(): string[] {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  const cur = useCheckin((s) => s.swappedToday[p]);
  return cur?.day === todayKey() ? cur.ids : NO_IDS;
}
export function useSleepPrefs(): SleepPrefs {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useCheckin((s) => s.sleepPrefs?.[p]) ?? DEFAULT_SLEEP;
}
