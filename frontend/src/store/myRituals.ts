import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useUser } from "./user";
import { orderBlocks, type MyRitual } from "../rooted/myRitual";

interface State {
  byProfile: Record<string, MyRitual[]>;
  save(r: Omit<MyRitual, "id"> & { id?: string }): string;
  remove(id: string): void;
}
const pid = () => useUser.getState().activeProfileId ?? "guest";

/** Rituals someone has built from the app's own steps. Kept on this device. */
export const useMyRitualStore = create<State>()(
  persist(
    (set, get) => ({
      byProfile: {},
      save(r) {
        const p = pid();
        const id = r.id ?? `mine-${Date.now().toString(36)}`;
        const next: MyRitual = { id, name: r.name.trim().slice(0, 40), when: r.when, blocks: orderBlocks(r.blocks) };
        const cur = get().byProfile[p] ?? [];
        set({ byProfile: { ...get().byProfile, [p]: [...cur.filter((x) => x.id !== id), next].slice(-20) } });
        return id;
      },
      remove(id) {
        const p = pid();
        set({ byProfile: { ...get().byProfile, [p]: (get().byProfile[p] ?? []).filter((x) => x.id !== id) } });
      },
    }),
    { name: "rooted-my-rituals", version: 1 },
  ),
);
const EMPTY: MyRitual[] = [];
export function useMyRituals(): MyRitual[] {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useMyRitualStore((s) => s.byProfile[p] ?? EMPTY);
}
