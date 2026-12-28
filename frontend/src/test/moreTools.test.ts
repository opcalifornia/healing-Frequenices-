import { describe, expect, it } from "vitest";
import { AREAS, LENGTHS, POSITIONS, buildSession } from "../rooted/moveBuilder";
import { ROUTINES } from "../rooted/moveContent";
import { clock, energyWindows, jetLagPlan, sleepDebt, windowNow, WATSON, VAN_DONGEN, EASTMAN } from "../rooted/sleepModel";
import { MOMENTS } from "../rooted/moments";
import { TECHNIQUES } from "../rooted/breathContent";
import { lowRun } from "../rooted/lowRun";

describe("build a movement session to fit", () => {
  it("fills the time asked for, for every combination offered", () => {
    for (const minutes of LENGTHS) for (const a of AREAS) for (const p of POSITIONS) {
      const r = buildSession({ minutes, area: a.id, position: p.id });
      if (!r) continue;
      const secs = r.moves.reduce((s, m) => s + m.secs, 0);
      expect(secs, `${minutes} ${a.id} ${p.id}`).toBeLessThanOrEqual(minutes * 60 + 30);
      expect(secs).toBeGreaterThan(0);
      expect(new Set(r.moves.map((m) => m.name)).size).toBe(r.moves.length);
      expect(r.id).toBe("built");
    }
    const full = buildSession({ minutes: 10, area: "all", position: "any" })!;
    expect(full.moves.reduce((s, m) => s + m.secs, 0)).toBeGreaterThanOrEqual(9 * 60);
  });
  it("only uses seated moves when asked, or when the person's profile needs it", () => {
    const seated = new Set(ROUTINES.filter((r) => ["desk", "chair", "neck", "rise", "chairstrength"].includes(r.id)).flatMap((r) => r.moves.map((m) => m.name)));
    for (const o of [{ minutes: 5, area: "all" as const, position: "seated" as const }, { minutes: 5, area: "neck" as const, position: "floor" as const, seatedOnly: true }]) {
      const r = buildSession(o)!;
      expect(r).not.toBeNull();
      for (const m of r.moves) expect(seated.has(m.name), m.name).toBe(true);
    }
  });
  it("leans toward the body area chosen and never includes a walk", () => {
    const neck = buildSession({ minutes: 5, area: "neck", position: "any" })!;
    const fromNeckRoutines = new Set(ROUTINES.filter((r) => ["neck", "desk", "chair"].includes(r.id)).flatMap((r) => r.moves.map((m) => m.name)));
    expect(neck.moves.filter((m) => fromNeckRoutines.has(m.name)).length).toBeGreaterThan(0);
    expect(neck.name).toMatch(/neck and shoulders session/);
    for (const a of AREAS) expect(buildSession({ minutes: 15, area: a.id, position: "any" })!.moves.some((m) => m.name === "Easy walk")).toBe(false);
  });
});

describe("sleep need and debt", () => {
  const days = (hours: number[]) => Object.fromEntries(hours.map((h, i) => [new Date(Date.UTC(2026, 2, 20 - i, 12)).toISOString().slice(0, 10), h]));
  it("needs a few nights before saying anything", () => {
    expect(sleepDebt(days([7, 6]), "2026-03-20")).toBeNull();
  });
  it("adds up the shortfall against the person's own need", () => {
    const d = sleepDebt(days([6, 6, 6, 6]), "2026-03-20", 8)!;
    expect(d).toMatchObject({ nights: 4, average: 6, debt: 8, shortNights: 4, label: "Running short" });
    expect(d.text).toBe("You've averaged 6 hours over 4 nights. Against 8 a night, that's about 8 hours short in total.");
    expect(sleepDebt(days([8, 8.5, 7.9]), "2026-03-20", 8)!.label).toBe("On track");
    expect(sleepDebt(days([7.5, 7.5, 7.5]), "2026-03-20", 8)!.label).toBe("A little short");
  });
  it("doesn't let a lie-in go negative, and ignores nights older than two weeks", () => {
    expect(sleepDebt(days([10, 10, 10]), "2026-03-20", 8)!.debt).toBe(0);
    expect(sleepDebt({ ...days([8, 8, 8]), "2026-01-01": 2 }, "2026-03-20", 8)!.nights).toBe(3);
  });
  it("cites real sources", () => {
    for (const s of [WATSON, VAN_DONGEN, EASTMAN]) expect(s.url).toMatch(/^https:\/\/doi\.org\/10\./);
  });
});

describe("energy windows", () => {
  it("lays the day out in order between waking and bed", () => {
    const w = energyWindows("07:00", "23:00");
    expect(w.map((x) => x.id)).toEqual(["inertia", "peak1", "dip", "peak2", "winddown"]);
    for (let i = 1; i < w.length; i++) expect(w[i].from).toBeGreaterThanOrEqual(w[i - 1].from);
    expect(clock(w[0].from)).toBe("7:00 am");
    expect(clock(w[4].from)).toBe("9:00 pm");
    const dip = w.find((x) => x.id === "dip")!;
    expect(dip.from / 60).toBeGreaterThan(13);
    expect(dip.to / 60).toBeLessThan(17);
    expect(windowNow(w, 14 * 60 + 30)?.id).toBe("dip");
    expect(windowNow(w, 3 * 60)).toBeUndefined();
  });
  it("works for a night-shift schedule that crosses midnight", () => {
    const w = energyWindows("15:00", "07:00");
    expect(w[4].to - w[0].from).toBe(16 * 60);
    expect(clock(w[4].to)).toBe("7:00 am");
    expect(windowNow(w, 5 * 60 + 30)?.id).toBe("winddown");
  });
});

describe("jet lag light plan", () => {
  it("moves the clock earlier going east, an hour a day, with light after the low point", () => {
    const p = jetLagPlan(6, "east", "07:00")!;
    expect(p).toMatchObject({ later: false, hours: 6, shiftPerDay: 1 });
    expect(p.days).toHaveLength(7);
    // Home low point 4am reads as 10am on a clock six hours ahead.
    expect(clock(p.days[0].avoid[1])).toBe("10:00 am");
    expect(clock(p.days[0].seek[0])).toBe("10:00 am");
    expect(clock(p.days[0].seek[1])).toBe("1:00 pm");
    expect(p.days[0].left).toBe(6);
    expect(p.days[6].left).toBe(0);
    expect(clock(p.days[6].avoid[1])).toBe("4:00 am"); // back to three hours before waking
    expect(p.summary).toMatch(/earlier by about 6 hours.*about 6 days/);
  });
  it("moves the clock later going west, faster, with light before the low point", () => {
    const p = jetLagPlan(6, "west", "07:00")!;
    expect(p).toMatchObject({ later: true, hours: 6, shiftPerDay: 1.5 });
    expect(p.days).toHaveLength(5);
    expect(clock(p.days[0].avoid[0])).toBe("10:00 pm");
    expect(clock(p.days[0].seek[1])).toBe("10:00 pm");
    expect(clock(p.days[0].seek[0])).toBe("7:00 pm");
    expect(clock(p.days[4].avoid[0])).toBe("4:00 am");
  });
  it("treats a very long eastward trip as going west the other way round", () => {
    const p = jetLagPlan(10, "east", "07:00")!;
    expect(p).toMatchObject({ later: true, hours: 14 });
    expect(p.days.at(-1)!.left).toBe(0);
    // 4am + 10h = 2pm on arrival; delaying 14h brings it to 4am.
    expect(clock(p.days[0].avoid[0])).toBe("2:00 pm");
    expect(clock(p.days.at(-1)!.avoid[0])).toBe("4:00 am");
  });
  it("doesn't make a plan for a one-hour hop or nonsense", () => {
    expect(jetLagPlan(1, "east", "07:00")).toBeNull();
    expect(jetLagPlan(13, "west", "07:00")).toBeNull();
  });
});

describe("breathing for the moment", () => {
  it("points every moment at a real technique", () => {
    const ids = new Set(TECHNIQUES.map((t) => t.id));
    for (const m of MOMENTS) expect(ids.has(m.technique), m.id).toBe(true);
    expect(JSON.stringify(MOMENTS).toLowerCase()).not.toMatch(/\bcalm\b(?!")/);
  });
});

describe("a run of low days", () => {
  const moods = (xs: Array<number | undefined>) => Object.fromEntries(xs.map((m, i) => [new Date(Date.UTC(2026, 2, 20 - i, 12)).toISOString().slice(0, 10), m]));
  it("speaks up after three low days in a week when the latest is low", () => {
    const r = lowRun(moods([2, 2, 4, 1]), "2026-03-20")!;
    expect(r).toMatchObject({ days: 3, urgent: false });
    expect(r.text).toMatch(/gentle with yourself/);
  });
  it("stays quiet when things have lifted, when there's little to go on, or when dismissed today", () => {
    expect(lowRun(moods([4, 2, 2, 2]), "2026-03-20")).toBeNull();
    expect(lowRun(moods([2, 2]), "2026-03-20")).toBeNull();
    expect(lowRun(moods([2, 2, 2]), "2026-03-20", "2026-03-20")).toBeNull();
    expect(lowRun(moods([2, 2, 2]), "2026-03-20", "2026-03-19")).not.toBeNull();
    expect(lowRun({ ...moods([undefined, 3]), "2026-03-01": 1, "2026-03-02": 1, "2026-03-03": 1 }, "2026-03-20")).toBeNull();
  });
  it("is more direct after several very hard days, and never diagnoses", () => {
    const r = lowRun(moods([1, 1, undefined, 1]), "2026-03-20")!;
    expect(r.urgent).toBe(true);
    expect(r.text).toMatch(/don't have to carry that alone/);
    expect(r.text.toLowerCase()).not.toMatch(/depress|disorder|diagnos/);
  });
});

describe("next lesson on Home", () => {
  it("carries on in the library someone is working through", async () => {
    const { todayExtras } = await import("../rooted/todayExtras");
    const all = ["a1", "a2", "b1", "b2", "b3"].map((id) => ({ id, title: id.toUpperCase(), to: `/${id}` }));
    const next = (read: string[]) => todayExtras({ nowMin: 600, today: "2026-03-20", dinner: null, watching: null, lessons: { read, all } }).find((x) => x.kind === "Lesson")?.title;
    expect(next([])).toBeUndefined();
    expect(next(["a1"])).toBe("A2");
    expect(next(["b1"])).toBe("B2"); // not back to A1
    expect(next(["a1", "b2"])).toBe("B3");
    expect(next(["b1", "b2", "b3"])).toBe("A1"); // wraps when a library is finished
    expect(next(["a1", "a2", "b1", "b2", "b3"])).toBeUndefined();
  });
});

describe("new movement figures", () => {
  it("keeps every pose inside the drawing box with feet on or above the floor", async () => {
    const { POSES } = await import("../rooted/poses");
    for (const [name, pose] of Object.entries(POSES)) for (const [joint, [x, y]] of Object.entries(pose)) {
      expect(x, `${name}.${joint}`).toBeGreaterThanOrEqual(0);
      expect(x, `${name}.${joint}`).toBeLessThanOrEqual(100);
      expect(y, `${name}.${joint}`).toBeGreaterThanOrEqual(0);
      expect(y, `${name}.${joint}`).toBeLessThanOrEqual(93);
    }
    expect(Object.keys(POSES).length).toBeGreaterThanOrEqual(74);
  });
  it("adds strength routines whose moves add up to the stated length and all offer an easier way where they load the body", () => {
    const ids = ["strength", "chairstrength", "core", "standingyoga"];
    for (const id of ids) {
      const r = ROUTINES.find((x) => x.id === id)!;
      expect(r, id).toBeTruthy();
      const secs = r.moves.reduce((a, m) => a + m.secs, 0);
      expect(Math.abs(secs / 60 - r.minutes), id).toBeLessThanOrEqual(0.75);
      expect(r.moves.filter((m) => m.easier).length, id).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(r)).not.toMatch(/\bcalm\b|burn|toned|calorie/i);
    }
    expect(ROUTINES.filter((r) => r.kind === "strength")).toHaveLength(3);
    // The chair routine never asks anyone to stand.
    expect(ROUTINES.find((r) => r.id === "chairstrength")!.moves.some((m) => m.b === "stand" || m.a === "stand")).toBe(false);
  });
  it("gives seated profiles a seated strength routine", async () => {
    const { safeRoutine } = await import("../rooted/programs");
    const { flags } = await import("../store/wellness");
    const seated = { ...flags([]), seated: true };
    expect(safeRoutine("strength", seated)).toBe("chairstrength");
    expect(safeRoutine("core", seated)).toBe("chairstrength");
    expect(safeRoutine("standingyoga", seated)).toBe("desk");
    expect(safeRoutine("strength", flags([]))).toBe("strength");
  });
});

describe("what's new", () => {
  it("links every item to a real route and shows until the current list has been seen", async () => {
    const { WHATS_NEW, WHATS_NEW_VERSION, hasUnseenNews } = await import("../rooted/whatsNew");
    const { readFileSync } = await import("node:fs");
    const app = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
    for (const n of WHATS_NEW) {
      const path = n.to.split(/[?#]/)[0];
      expect(app.includes(`path="${path}"`), n.to).toBe(true);
      expect(`${n.title} ${n.body}`).not.toMatch(/\bcalm\b/i);
    }
    expect(hasUnseenNews(null)).toBe(true);
    expect(hasUnseenNews("older")).toBe(true);
    expect(hasUnseenNews(WHATS_NEW_VERSION)).toBe(false);
  });
});
