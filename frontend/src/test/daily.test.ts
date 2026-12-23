import { describe, expect, it } from "vitest";
import { deflateRawSync } from "node:zlib";
import { HealthCollector, healthSummary, importHealthFile, parseHealthXml, zipEntries } from "../rooted/healthImport";
import { HABITS, MIN_DAYS, PATTERN_CAVEAT, checkedDays, findPatterns, habitOfKind, weekStats, withDerived, type DayRow } from "../rooted/insights";
import { ITEMS, lowMood, lowRest, pickFor, planNote, skipCounts } from "../rooted/plan";
import type { AboutYou } from "../store/wellness";

const rec = (type: string, start: string, end: string, value: string, source = "Watch") =>
  `<Record type="${type}" sourceName="${source}" unit="x" creationDate="${end} -0700" startDate="${start} -0700" endDate="${end} -0700" value="${value}"/>`;
const XML = [
  `<?xml version="1.0" encoding="UTF-8"?><HealthData locale="en_US">`,
  rec("HKQuantityTypeIdentifierStepCount", "2026-03-01 09:00:00", "2026-03-01 09:10:00", "1200", "iPhone"),
  rec("HKQuantityTypeIdentifierStepCount", "2026-03-01 09:00:00", "2026-03-01 09:10:00", "1500", "Watch"),
  rec("HKQuantityTypeIdentifierStepCount", "2026-03-01 15:00:00", "2026-03-01 15:30:00", "3000", "Watch"),
  rec("HKCategoryTypeIdentifierSleepAnalysis", "2026-03-01 23:10:00", "2026-03-02 02:10:00", "HKCategoryValueSleepAnalysisAsleepCore"),
  rec("HKCategoryTypeIdentifierSleepAnalysis", "2026-03-02 02:10:00", "2026-03-02 02:40:00", "HKCategoryValueSleepAnalysisAwake"),
  rec("HKCategoryTypeIdentifierSleepAnalysis", "2026-03-02 02:40:00", "2026-03-02 06:40:00", "HKCategoryValueSleepAnalysisAsleepREM"),
  rec("HKCategoryTypeIdentifierSleepAnalysis", "2026-03-02 22:00:00", "2026-03-03 06:00:00", "HKCategoryValueSleepAnalysisInBed", "iPhone"),
  rec("HKQuantityTypeIdentifierRestingHeartRate", "2026-03-02 08:00:00", "2026-03-02 08:00:00", "58"),
  rec("HKQuantityTypeIdentifierRestingHeartRate", "2026-03-02 20:00:00", "2026-03-02 20:00:00", "62"),
  `<Record type="HKQuantityTypeIdentifierHeartRateVariabilitySDNN" sourceName="A &amp; B&apos;s Watch" startDate="2026-03-02 03:00:00 -0700" endDate="2026-03-02 03:01:00 -0700" value="44.5">\n <MetadataEntry key="x" value="y"/>\n</Record>`,
  rec("HKQuantityTypeIdentifierAppleExerciseTime", "2026-03-02 17:00:00", "2026-03-02 17:01:00", "1"),
  rec("HKQuantityTypeIdentifierAppleExerciseTime", "2026-03-02 17:01:00", "2026-03-02 17:02:00", "1"),
  rec("HKQuantityTypeIdentifierBodyMass", "2026-03-02 17:01:00", "2026-03-02 17:02:00", "70"),
  `</HealthData>`,
].join("\n");

/** A minimal zip with one file, built by hand so the reader is tested against the real format. */
function zipOf(name: string, text: string, deflate = true): Blob {
  const raw = Buffer.from(text);
  const data = deflate ? deflateRawSync(raw) : raw;
  const n = Buffer.from(name);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(deflate ? 8 : 0, 8); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(n.length, 26);
  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(deflate ? 8 : 0, 10); cd.writeUInt32LE(data.length, 20); cd.writeUInt32LE(raw.length, 24); cd.writeUInt16LE(n.length, 28); cd.writeUInt32LE(0, 42);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + n.length, 12); end.writeUInt32LE(30 + n.length + data.length, 16);
  return new Blob([local, n, data, cd, n, end]);
}

describe("Apple Health import", () => {
  it("reduces records to one summary per day", async () => {
    const { days, records } = await parseHealthXml([XML]);
    expect(records).toBe(11); // the awake stretch and the body weight record are skipped
    expect(days["2026-03-01"].steps).toBe(4500); // the watch's count, not phone + watch added together
    expect(days["2026-03-02"].sleepHours).toBe(7); // 3h + 4h asleep; the awake half hour isn't counted; lands on the wake-up day
    expect(days["2026-03-03"].sleepHours).toBe(8); // only time in bed was recorded, so that is used
    expect(days["2026-03-02"].restingHr).toBe(60);
    expect(days["2026-03-02"].hrv).toBe(45);
    expect(days["2026-03-02"].exerciseMin).toBe(2);
    expect(healthSummary(days)).toMatchObject({ days: 3, from: "2026-03-01", to: "2026-03-03", steps: 1, sleep: 2 });
  });
  it("gets the same answer however the file is cut into pieces", async () => {
    const whole = (await parseHealthXml([XML])).days;
    for (const size of [1, 7, 64, 333]) {
      const parts: string[] = [];
      for (let i = 0; i < XML.length; i += size) parts.push(XML.slice(i, i + size));
      expect((await parseHealthXml(parts)).days, `chunks of ${size}`).toEqual(whole);
    }
  });
  it("ignores nonsense values", () => {
    const c = new HealthCollector();
    c.add(rec("HKQuantityTypeIdentifierStepCount", "2026-03-01 09:00:00", "2026-03-01 09:10:00", "-5"));
    c.add(rec("HKQuantityTypeIdentifierStepCount", "bad", "bad", "50"));
    c.add(rec("HKQuantityTypeIdentifierRestingHeartRate", "2026-03-01 09:00:00", "2026-03-01 09:10:00", "400"));
    c.add(rec("HKCategoryTypeIdentifierSleepAnalysis", "2026-03-01 09:00:00", "2026-03-04 09:10:00", "HKCategoryValueSleepAnalysisAsleepCore"));
    expect(c.result()).toEqual({});
  });
  it("reads the export straight out of the zip, compressed or not", async () => {
    for (const deflate of [true, false]) {
      const zip = zipOf("apple_health_export/export.xml", XML, deflate);
      expect((await zipEntries(zip))[0]).toMatchObject({ name: "apple_health_export/export.xml", method: deflate ? 8 : 0 });
      const res = await importHealthFile(zip);
      expect(res.days["2026-03-01"].steps).toBe(4500);
    }
    expect((await importHealthFile(new Blob([XML]))).records).toBe(11);
  });
  it("explains itself when the file is wrong", async () => {
    await expect(importHealthFile(zipOf("notes.txt", "hello"))).rejects.toThrow(/No health records/);
    await expect(importHealthFile(new Blob(["<HealthData></HealthData>"]))).rejects.toThrow(/Export All Health Data/);
    await expect(importHealthFile(new Blob(["PK garbage that is not a real zip file at all"]))).rejects.toThrow(/zip/);
  });
});

const day = (i: number) => new Date(Date.UTC(2026, 2, 1 + i, 12)).toISOString().slice(0, 10);

describe("patterns in your own days", () => {
  it("stays quiet until there is enough to go on", () => {
    const few: DayRow[] = Array.from({ length: MIN_DAYS - 1 }, (_, i) => ({ day: day(i), mood: i % 2 ? 5 : 1, did: i % 2 ? ["move"] : [] }));
    expect(findPatterns(few)).toEqual([]);
    expect(checkedDays(few)).toBe(MIN_DAYS - 1);
  });
  it("finds a habit that goes with better days, and says how many days it rests on", () => {
    const rows: DayRow[] = Array.from({ length: 24 }, (_, i) => ({ day: day(i), mood: i % 2 ? 4 + (i % 4 === 1 ? 1 : 0) : 2 + (i % 4 === 0 ? 1 : 0), energy: 3, did: i % 2 ? ["move"] : [] }));
    const f = findPatterns(rows);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ habit: "move", outcome: "mood", nWith: 12, nWithout: 12, strength: "Early pattern" });
    expect(f[0].diff).toBeGreaterThan(1);
    expect(f[0].text).toMatch(/^On days you did a movement routine, your mood averaged 4\.5 out of 5 \(12 days\)\. Other days it averaged 2\.5 \(12 days\)\.$/);
  });
  it("ignores small gaps and lopsided comparisons", () => {
    const flat: DayRow[] = Array.from({ length: 30 }, (_, i) => ({ day: day(i), mood: 3 + (i % 3 === 0 ? 1 : 0), did: i % 2 ? ["breath"] : [] }));
    expect(findPatterns(flat)).toEqual([]);
    const lopsided: DayRow[] = Array.from({ length: 30 }, (_, i) => ({ day: day(i), mood: i < 2 ? 5 : 2, did: i < 2 ? ["breath"] : [] }));
    expect(findPatterns(lopsided)).toEqual([]);
  });
  it("lines sleep up with the day before, and hours slept with the same day", () => {
    const rows: DayRow[] = Array.from({ length: 30 }, (_, i) => ({ day: day(i), sleepQ: i > 0 && (i - 1) % 2 ? 4.5 : 2, did: i % 2 ? ["light"] : [], sleepHours: i % 2 ? 8 : 5, energy: i % 2 ? 4 : 2 }));
    const f = findPatterns(rows);
    const light = f.find((x) => x.id === "light-sleepQ")!;
    expect(light.text).toMatch(/^The morning after days you got morning light/);
    expect(light.diff).toBeGreaterThan(2);
    expect(f.find((x) => x.id === "slept7-energy")!.diff).toBeCloseTo(2);
    expect(f.some((x) => x.id === "slept7-sleepQ")).toBe(false);
  });
  it("derives walking from the person's own usual, not a fixed target", () => {
    const rows = withDerived([{ day: day(0), steps: 2000, did: [] }, { day: day(1), steps: 2100, did: [] }, { day: day(2), steps: 4000, did: [] }]);
    expect(rows.map((r) => r.did.includes("steps"))).toEqual([false, false, true]);
  });
  it("maps logged practices to habits and keeps every habit linked", () => {
    expect(habitOfKind("breath:box")).toBe("breath");
    expect(habitOfKind("move:walk")).toBe("move");
    expect(habitOfKind("pmr")).toBe("still");
    expect(habitOfKind("something-else")).toBeUndefined();
    for (const h of Object.values(HABITS)) expect(h.to).toMatch(/^\//);
    expect(PATTERN_CAVEAT).toMatch(/not proof/);
  });
  it("summarises this week against last", () => {
    const rows: DayRow[] = Array.from({ length: 14 }, (_, i) => ({ day: day(i), mood: i < 7 ? 2 : 4, steps: 5000, did: [] }));
    const s = weekStats(rows, day(13));
    expect(s.find((x) => x.key === "mood")).toMatchObject({ now: 4, before: 2, days: 7 });
    expect(s.some((x) => x.key === "energy")).toBe(false);
  });
});

const about = { goals: ["energy", "focus"], considerations: [], minutes: 15, activity: "some", onboarded: true } as unknown as AboutYou;

describe("the plan bends to the day", () => {
  it("drops demanding things after a short night and favours gentle ones", () => {
    const usual = pickFor(about, "morning", 3).map((p) => p.id);
    expect(usual.some((id) => ["power", "c-morning", "focus-session"].includes(id))).toBe(true);
    for (const ctx of [{ sleep: 1 }, { sleepHours: 4.5 }, { energy: 2 }]) {
      const picks = pickFor(about, "morning", 3, new Set(), ctx).map((p) => p.id);
      expect(picks.length).toBeGreaterThan(0);
      expect(picks.some((id) => ["power", "c-morning", "focus-session"].includes(id)), JSON.stringify(ctx)).toBe(false);
      expect(picks).toContain("light");
      expect(lowRest(ctx)).toBe(true);
    }
    expect(planNote({ sleep: 2 })).toMatch(/gentler/i);
    expect(planNote({ energy: 1 })).toMatch(/lighter/i);
    expect(planNote({ energy: 5, sleep: 5 })).toMatch(/well rested/);
    expect(planNote({})).toBeNull();
    expect(planNote({ mood: 3, energy: 3, sleep: 3 })).toBeNull();
  });
  it("puts kind things first on a low day, whatever the goals", () => {
    const picks = pickFor(about, "midday", 3, new Set(), { mood: 1 }).map((p) => p.id);
    expect(picks[0]).toBe("c-sos");
    expect(lowMood({ mood: 2 })).toBe(true);
    expect(planNote({ mood: 1, sleep: 1 })).toBe("Kind things first today.");
  });
  it("learns from what keeps being passed over, and forgives after one done day", () => {
    const shown = { "2026-03-01": ["power", "light"], "2026-03-02": ["power", "light"], "2026-03-03": ["power", "box"], "2026-03-04": ["power"] };
    const done = { "2026-03-02": ["breath:box"], "2026-03-03": ["breath:box"] };
    const skips = skipCounts(shown, done, {}, "2026-03-04");
    expect(skips.power).toBe(3); // today isn't over, so it isn't counted
    expect(skips.box).toBe(0);
    expect(skips.light).toBeUndefined(); // the app can't see morning light being done, so it's never held against it
    expect(skipCounts(shown, { ...done, "2026-03-03": ["breath:power"] }, {}, "2026-03-04").power).toBe(0);
    expect(skipCounts({}, {}, { yoga: 2 }).yoga).toBe(4);
    const roomy = { ...about, minutes: 60 } as unknown as AboutYou;
    const before = pickFor(roomy, "morning", 20).map((p) => p.id);
    const after = pickFor(roomy, "morning", 20, new Set(), { skips: { [before[0]]: 5 } }).map((p) => p.id);
    expect(after[0]).not.toBe(before[0]);
    expect(after).toContain(before[0]); // sinks, never vanishes
  });
  it("only calls things demanding or gentle that exist", () => {
    const ids = new Set(ITEMS.map((i) => i.id));
    for (const id of ["power", "c-morning", "focus-session", "light", "water", "walk", "sigh", "calm", "c-sos", "dim", "pmr", "bedstretch", "winddown", "wake", "478", "gratitude"]) expect(ids.has(id), id).toBe(true);
  });
});

import { cleanHealthDays } from "../rooted/healthNative";
import { collectLocalData } from "../rooted/exportData";
import { readFileSync } from "node:fs";

describe("health data handling", () => {
  it("tidies what the phone returns and drops anything implausible", () => {
    const out = cleanHealthDays({ "2026-03-01": { steps: 8123.4, sleepHours: 7.26, restingHr: 58.4, hrv: 41.6, exerciseMin: 32 }, "2026-03-02": { steps: -4, sleepHours: 40, restingHr: 900 }, nonsense: { steps: 5 } });
    expect(out).toEqual({ "2026-03-01": { steps: 8123, sleepHours: 7.3, restingHr: 58, hrv: 42, exerciseMin: 32 } });
  });
  it("exports the person's own data without sign-in tokens", () => {
    const items: Record<string, string> = { "rooted-checkin": '{"a":1}', "hf-user": '{"b":2}', "rooted-auth-token": "secret", "other-site": "x", "rooted-plain": "not json" };
    const keys = Object.keys(items);
    const data = collectLocalData({ length: keys.length, key: (i) => keys[i] ?? null, getItem: (k) => items[k] ?? null });
    expect(data).toEqual({ "rooted-checkin": { a: 1 }, "hf-user": { b: 2 }, "rooted-plain": "not json" });
  });
  it("promises, in the app itself, that health data stays on the device and is never sold", () => {
    const page = readFileSync("src/pages/HealthData.tsx", "utf8");
    expect(page).toMatch(/stored on this device\. It is not uploaded/);
    expect(page).toMatch(/does not sell health data or use it for advertising/);
    expect(page).toMatch(/you would be asked first/);
    // Nothing in the import or the store talks to the network.
    for (const f of ["src/rooted/healthImport.ts", "src/store/checkin.ts", "src/rooted/insights.ts", "src/rooted/useDayRows.ts"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|api\(/);
  });
  it("keeps the native side and the web side agreeing on names", () => {
    const swift = readFileSync("plugins/rooted-heart/ios/Sources/RootedHeartPlugin/RootedHeartPlugin.swift", "utf8");
    for (const m of ["requestHealthRead", "readDailyHealth", "setWidgetData"]) {
      expect(swift).toContain(`CAPPluginMethod(name: "${m}"`);
      expect(swift).toContain(`@objc func ${m}(`);
    }
    for (const k of ["steps", "sleepHours", "restingHr", "hrv", "exerciseMin"]) expect(swift).toContain(`"${k}"`);
    const widget = readFileSync("ios/Widgets/RootedWidgets.swift", "utf8");
    expect(widget).toContain("group.app.rooted.health");
    expect(swift).toContain("group.app.rooted.health");
    for (const k of ["day", "checkedIn", "waterMl", "waterGoalMl", "next", "done"]) expect(widget).toMatch(new RegExp(`var ${k}:`));
  });
});
