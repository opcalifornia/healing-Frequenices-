import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useUser } from "./user";
import { isFinished, type Playable, type WatchMap } from "../rooted/videoLogic";

/** What is playing in the video player, and where each profile got to in each video (kept on this device). */
interface State {
  watched: Record<string, WatchMap>;
  list: Playable[];
  index: number;
  open: boolean;
  play(list: Playable[], index?: number): void;
  playLocalFile(file: File): void;
  next(): void;
  close(): void;
  save(id: string, t: number, d: number): void;
}
const pid = () => useUser.getState().activeProfileId ?? "guest";
let blobUrl: string | null = null;
const freeBlob = () => { if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; } };

export const useVideo = create<State>()(
  persist(
    (set, get) => ({
      watched: {},
      list: [],
      index: 0,
      open: false,
      play(list, index = 0) {
        if (!list.length) return;
        freeBlob();
        set({ list, index: Math.min(Math.max(0, index), list.length - 1), open: true });
      },
      playLocalFile(file) {
        freeBlob();
        blobUrl = URL.createObjectURL(file);
        set({ list: [{ id: `local-${file.name}`, title: file.name.replace(/\.[^.]+$/, ""), sub: "Preview from this device. Not uploaded.", media: { video: blobUrl }, local: true }], index: 0, open: true });
      },
      next() {
        const { index, list } = get();
        if (index + 1 < list.length) set({ index: index + 1 });
        else get().close();
      },
      close() {
        freeBlob();
        set({ open: false, list: [], index: 0 });
      },
      save(id, t, d) {
        if (!Number.isFinite(t) || !Number.isFinite(d) || d <= 0) return;
        const p = pid();
        const mine = get().watched[p] ?? {};
        // Once finished, a video stays finished even if it is replayed from the start.
        const done = isFinished(t, d) || !!mine[id]?.done;
        set({ watched: { ...get().watched, [p]: { ...mine, [id]: { t, d, at: Date.now(), ...(done ? { done: true } : {}) } } } });
      },
    }),
    { name: "rooted-video", version: 1, partialize: (s) => ({ watched: s.watched }) as State },
  ),
);

const EMPTY: WatchMap = {};
export function useWatched(): WatchMap {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  return useVideo((s) => s.watched[p] ?? EMPTY);
}
