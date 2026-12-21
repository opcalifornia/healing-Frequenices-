import { describe, expect, it } from "vitest";
import { clock, continueWatching, isFinished, nextUp, playablesOf, resumeAt, type WatchMap } from "../rooted/videoLogic";
import type { Catalog, Title } from "../types";

const media = (n: string) => ({ video: `https://example.com/${n}.mp4` });
const show: Title = {
  id: "s", kind: "show", name: "Show", tagline: "t", description: "d", tags: [], year: 2026, art: { hue: 1, pattern: "rings" },
  seasons: [
    { number: 1, episodes: [{ id: "e1", number: 1, name: "One", description: "", durationMin: 10, media: media("1") }, { id: "e2", number: 2, name: "Two", description: "", durationMin: 10 }] },
    { number: 2, episodes: [{ id: "e3", number: 1, name: "Three", description: "", durationMin: 10, media: media("3") }] },
  ],
};
const list = playablesOf(show);

describe("video logic", () => {
  it("lists only episodes that have a video, in order, with season and episode labels", () => {
    expect(list.map((p) => p.id)).toEqual(["e1", "e3"]);
    expect(list[1].sub).toBe("Show · S2 E1");
    expect(playablesOf({ ...show, seasons: undefined, media: media("f") })).toHaveLength(1);
    expect(playablesOf({ ...show, seasons: [] })).toEqual([]);
  });
  it("treats a video as finished near the end", () => {
    expect(isFinished(580, 600)).toBe(true);
    expect(isFinished(300, 600)).toBe(false);
    expect(isFinished(95, 100)).toBe(true);
    expect(isFinished(10, 0)).toBe(false);
    expect(isFinished(21, 40)).toBe(false);
  });
  it("resumes a little before the saved spot, but not at the very start or after finishing", () => {
    expect(resumeAt({ t: 120, d: 600, at: 1 })).toBe(117);
    expect(resumeAt({ t: 4, d: 600, at: 1 })).toBe(0);
    expect(resumeAt({ t: 590, d: 600, at: 1 })).toBe(0);
    expect(resumeAt({ t: 120, d: 600, at: 1, done: true })).toBe(0);
    expect(resumeAt(undefined)).toBe(0);
  });
  it("picks what to play next: in progress, then first unfinished, then the first", () => {
    expect(nextUp(list, {})).toEqual({ index: 0, resume: false });
    expect(nextUp(list, { e1: { t: 600, d: 600, at: 1, done: true } })).toEqual({ index: 1, resume: false });
    expect(nextUp(list, { e1: { t: 600, d: 600, at: 1, done: true }, e3: { t: 200, d: 600, at: 2 } })).toEqual({ index: 1, resume: true });
    expect(nextUp(list, { e1: { t: 600, d: 600, at: 1, done: true }, e3: { t: 600, d: 600, at: 2, done: true } })).toEqual({ index: 0, resume: false });
    expect(nextUp([], {})).toBeNull();
  });
  it("builds a continue-watching row, newest first, without finished videos", () => {
    const catalog = { titles: { s: show }, sections: {} } as unknown as Catalog;
    const w: WatchMap = { e1: { t: 100, d: 600, at: 5 }, e3: { t: 200, d: 600, at: 9 } };
    expect(continueWatching(catalog, w).map((x) => x.item.id)).toEqual(["e3", "e1"]);
    expect(continueWatching(catalog, { e1: { t: 600, d: 600, at: 5, done: true } })).toEqual([]);
  });
  it("formats time", () => {
    expect(clock(65)).toBe("1:05");
    expect(clock(3725)).toBe("1:02:05");
  });
});
