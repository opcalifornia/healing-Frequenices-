import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useUser } from "./user";

/** Private reframing notes, per profile, kept on this device only. */
export interface Reframe {
  id: string;
  at: number;
  facts: string;
  feelings: string[];
  story: string;
  other: string;
  next: string;
}
interface State {
  items: Record<string, Reframe[]>;
  add(r: Omit<Reframe, "id" | "at">): void;
  remove(id: string): void;
}
const pid = () => useUser.getState().activeProfileId ?? "guest";

export const useReframes = create<State>()(
  persist(
    (set, get) => ({
      items: {},
      add(r) {
        const p = pid();
        const item = { ...r, id: `rf-${Date.now().toString(36)}`, at: Date.now() };
        set({ items: { ...get().items, [p]: [item, ...(get().items[p] ?? [])].slice(0, 100) } });
      },
      remove(id) {
        const p = pid();
        set({ items: { ...get().items, [p]: (get().items[p] ?? []).filter((x) => x.id !== id) } });
      },
    }),
    { name: "rooted-reframes", version: 1 },
  ),
);
const EMPTY: Reframe[] = [];
export function useMyReframes(): Reframe[] {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useReframes((s) => s.items[p] ?? EMPTY);
}
