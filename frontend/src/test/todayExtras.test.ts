import { describe, expect, it } from "vitest";
import { todayExtras } from "../rooted/todayExtras";
import { computeSchedule } from "../rooted/ritualLogic";

const times = computeSchedule("07:00", "23:00");
const names = { revive: "Revive", calm: "Calm", unwind: "Unwind" };
const enabled = { revive: true, calm: true, unwind: true };
const base = { nowMin: 8 * 60, today: "2026-12-21" };

describe("pick up where you left off", () => {
  it("shows nothing for someone who hasn't started anything", () => {
    expect(todayExtras({ ...base, rituals: { onboarded: false, times, enabled, log: {}, names }, dinner: null, watching: null, lessons: { read: [], all: [{ id: "a", title: "A", to: "/x" }] } })).toEqual([]);
  });
  it("offers the ritual that fits the time, until both parts are done", () => {
    const r = (log = {}) => todayExtras({ ...base, rituals: { onboarded: true, times, enabled, log, names } });
    expect(r()[0]).toMatchObject({ kind: "Ritual", title: "Revive ritual", to: "/rituals/revive" });
    expect(r({ "2026-12-21": { revive: { drink: true } } })[0].sub).toMatch(/session left/);
    expect(r({ "2026-12-21": { revive: { drink: true, session: true } } })).toEqual([]);
    expect(todayExtras({ ...base, nowMin: 22 * 60, rituals: { onboarded: true, times, enabled, log: {}, names } })[0].title).toBe("Unwind ritual");
    expect(todayExtras({ ...base, rituals: { onboarded: true, times, enabled: { ...enabled, revive: false }, log: {}, names } })).toEqual([]);
  });
  it("adds tonight's dinner, an unfinished video and the next unread lesson", () => {
    const out = todayExtras({
      ...base,
      dinner: { id: "dal", title: "Dal", minutes: 25 },
      watching: { title: "Ep 2", sub: "Show · S1 E2", entry: { t: 300, d: 900, at: 1 } },
      lessons: { read: ["a"], all: [{ id: "a", title: "A", to: "/a" }, { id: "b", title: "B", to: "/b" }] },
    });
    expect(out.map((x) => x.kind)).toEqual(["Dinner", "Watching", "Lesson"]);
    expect(out[0].to).toBe("/nourish?recipe=dal");
    expect(out[1].sub).toMatch(/10 min left/);
    expect(out[2]).toMatchObject({ title: "B", to: "/b" });
    expect(out[2].sub).toMatch(/1 of 2 read/);
  });
  it("never shows more than four", () => {
    const out = todayExtras({ ...base, rituals: { onboarded: true, times, enabled, log: {}, names }, dinner: { id: "d", title: "D", minutes: 5 }, watching: { title: "v", sub: "s", entry: { t: 100, d: 900, at: 1 } }, lessons: { read: ["a"], all: [{ id: "a", title: "A", to: "/a" }, { id: "b", title: "B", to: "/b" }] } });
    expect(out).toHaveLength(4);
  });
});

import { ROUTINES } from "../rooted/moveContent";
import { ROUTINE_MUSCLES } from "../rooted/MuscleMap";
import { COMBOS } from "../rooted/comboContent";
import { safeRoutine } from "../rooted/programs";

describe("move and combo content", () => {
  it("has a muscle map for every routine, so the What it works tab can't crash", () => {
    expect(ROUTINES.length).toBeGreaterThanOrEqual(16);
    for (const r of ROUTINES) expect(ROUTINE_MUSCLES[r.id]?.muscles.length, r.id).toBeGreaterThan(0);
  });
  it("keeps seated people on seated routines", () => {
    const seated = { seated: true } as Parameters<typeof safeRoutine>[1];
    expect(safeRoutine("chair", seated)).toBe("chair");
    expect(safeRoutine("desk", seated)).toBe("desk");
    expect(safeRoutine("yoga", seated)).toBe("desk");
  });
  it("has more combos, with unique ids and no forbidden wording", () => {
    expect(COMBOS.length).toBeGreaterThanOrEqual(13);
    expect(new Set(COMBOS.map((c) => c.id)).size).toBe(COMBOS.length);
    const text = JSON.stringify([COMBOS, ROUTINES]).toLowerCase();
    for (const bad of ["cures", "heals", "detox", "miracle"]) expect(text, bad).not.toContain(bad);
    expect(JSON.stringify([COMBOS.map((c) => [c.name, c.tagline, c.why]), ROUTINES.map((r) => [r.name, r.when])]).toLowerCase()).not.toMatch(/\bcalm\b/);
  });
});
