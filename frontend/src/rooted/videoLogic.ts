import type { Catalog, Title, VideoMedia } from "../types";

/** One thing the video player can play. */
export interface Playable {
  id: string;
  title: string;
  sub: string;
  media: VideoMedia;
  showId?: string;
  /** Made from a file on this device for previewing. Never saved to history. */
  local?: boolean;
}

export interface WatchEntry {
  /** Seconds watched up to. */
  t: number;
  /** Length in seconds. */
  d: number;
  at: number;
  done?: boolean;
}
export type WatchMap = Record<string, WatchEntry>;

/** Episodes (or the title itself) that have a video, in order. */
export function playablesOf(t: Title): Playable[] {
  const out: Playable[] = [];
  if (t.media) out.push({ id: t.id, title: t.name, sub: t.tagline, media: t.media, showId: t.id });
  for (const s of t.seasons ?? []) for (const e of s.episodes) if (e.media) out.push({ id: e.id, title: e.name, sub: `${t.name} · S${s.number} E${e.number}`, media: e.media, showId: t.id });
  return out;
}

/** Finished past 92%, or within 30 seconds of the end for anything longer than five minutes (credits). */
export const isFinished = (t: number, d: number) => d > 0 && (t / d >= 0.92 || (d > 300 && t >= d - 30));

/** Where to start: a saved spot, unless it is the very beginning or the video was finished. */
export function resumeAt(e: WatchEntry | undefined): number {
  if (!e || e.done || e.t < 10 || isFinished(e.t, e.d)) return 0;
  return Math.max(0, e.t - 3);
}

/** What the big button should play: the episode in progress, else the first not finished, else the first. */
export function nextUp(list: Playable[], watched: WatchMap): { index: number; resume: boolean } | null {
  if (!list.length) return null;
  const inProgress = list
    .map((p, index) => ({ index, e: watched[p.id] }))
    .filter((x) => x.e && !x.e.done && resumeAt(x.e) > 0)
    .sort((a, b) => b.e!.at - a.e!.at)[0];
  if (inProgress) return { index: inProgress.index, resume: true };
  const first = list.findIndex((p) => !watched[p.id]?.done);
  return { index: first < 0 ? 0 : first, resume: false };
}

/** Unfinished videos, most recent first, for a Continue watching row. */
export function continueWatching(catalog: Catalog, watched: WatchMap): Array<{ show: Title; item: Playable; entry: WatchEntry; index: number }> {
  const out: Array<{ show: Title; item: Playable; entry: WatchEntry; index: number }> = [];
  for (const t of Object.values(catalog.titles)) {
    const list = playablesOf(t);
    list.forEach((item, index) => {
      const entry = watched[item.id];
      if (entry && !entry.done && resumeAt(entry) > 0) out.push({ show: t, item, entry, index });
    });
  }
  return out.sort((a, b) => b.entry.at - a.entry.at);
}

export const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
};
