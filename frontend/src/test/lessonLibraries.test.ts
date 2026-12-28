import { describe, expect, it } from "vitest";
import type { GlossaryTerm, Lesson, Myth } from "../rooted/breatheLessons/types";
import { NOURISH_LESSONS, NOURISH_LESSON_MYTHS, NOURISH_LESSON_GLOSSARY } from "../rooted/lessons/nourish";
import { LIGHT_LESSONS, LIGHT_LESSON_MYTHS, LIGHT_LESSON_GLOSSARY } from "../rooted/lessons/light";
import { MOVE_LESSONS, MOVE_LESSON_MYTHS, MOVE_LESSON_GLOSSARY } from "../rooted/lessons/move";
import { SPIRIT_LESSONS, SPIRIT_LESSON_MYTHS, SPIRIT_LESSON_GLOSSARY } from "../rooted/lessons/spirit";
import { BLOCKS, MAX_BLOCKS, orderBlocks, ritualProblems, toCombo } from "../rooted/myRitual";
import { resolveSteps } from "../rooted/comboContent";
import { TECHNIQUES } from "../rooted/breathContent";
import { ROUTINES } from "../rooted/moveContent";
import { JOURNAL_PROMPTS, journalStats, lookBack, onThisDay, promptFor } from "../rooted/journalPrompts";
import { flags } from "../store/wellness";

const LIBS: Array<[string, Lesson[], Myth[], GlossaryTerm[], RegExp]> = [
  ["nourish", NOURISH_LESSONS, NOURISH_LESSON_MYTHS, NOURISH_LESSON_GLOSSARY, /superfood|toxic|lose weight|calorie|kcal|burn fat/i],
  ["light", LIGHT_LESSONS, LIGHT_LESSON_MYTHS, LIGHT_LESSON_GLOSSARY, /biohack|\bhack/i],
  ["spirit", SPIRIT_LESSONS, SPIRIT_LESSON_MYTHS, SPIRIT_LESSON_GLOSSARY, /manifest|vibration|energy healing|chakra/i],
  ["move", MOVE_LESSONS, MOVE_LESSON_MYTHS, MOVE_LESSON_GLOSSARY, /burn fat|lose weight|calorie|kcal|toned|bikini|shred/i],
];
const BANNED = /\bcalm\b|\bcure[sd]?\b|detox|miracle|guaranteed|claude|—|–| - /i;

describe.each(LIBS)("%s lesson library", (name, lessons, myths, glossary, extra) => {
  it("has seven full lessons across the levels", () => {
    expect(lessons).toHaveLength(7);
    expect(new Set(lessons.map((l) => l.id)).size).toBe(7);
    expect(new Set(lessons.map((l) => l.level))).toEqual(new Set(["Start here", "Go deeper", "Expert"]));
    for (const l of lessons) {
      expect(l.id.startsWith(`${name}-`), l.id).toBe(true);
      expect(l.blocks.length, l.id).toBeGreaterThanOrEqual(10);
      expect(l.blocks.some((b) => b.type === "fact"), l.id).toBe(true);
      for (const tone of ["key", "care", "try"]) expect(l.blocks.some((b) => b.type === "callout" && b.tone === tone), `${l.id} ${tone}`).toBe(true);
      expect(l.sources.length, l.id).toBeGreaterThanOrEqual(2);
      for (const s of l.sources) expect(s.url, l.id).toMatch(/^https:\/\//);
      expect(l.tryIt?.to, l.id).toMatch(/^\//);
    }
  });
  it("gives every lesson a two-question quiz with a valid answer", () => {
    for (const l of lessons) {
      expect(l.quiz, l.id).toHaveLength(2);
      for (const q of l.quiz!) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(q.why.length).toBeGreaterThan(10);
      }
    }
    // The right answer isn't always in the same place.
    expect(new Set(lessons.flatMap((l) => l.quiz!.map((q) => q.answer))).size).toBeGreaterThan(1);
  });
  it("keeps to the house rules on wording", () => {
    const text = JSON.stringify([lessons.map((l) => ({ ...l, sources: [] })), myths.map((m) => ({ ...m, source: undefined })), glossary]);
    expect(text.match(BANNED)?.[0]).toBeUndefined();
    expect(text.match(extra)?.[0]).toBeUndefined();
  });
  it("has myths and a glossary", () => {
    expect(myths.length).toBeGreaterThanOrEqual(5);
    expect(glossary.length).toBeGreaterThanOrEqual(10);
    expect(new Set(glossary.map((g) => g.term.toLowerCase())).size).toBe(glossary.length);
  });
});

describe("build your own ritual", () => {
  it("only offers steps the app can actually guide, and never fast breathing", () => {
    const techniques = new Set(TECHNIQUES.map((t) => t.id));
    const routines = new Set(ROUTINES.map((r) => r.id));
    expect(new Set(BLOCKS.map((b) => b.id)).size).toBe(BLOCKS.length);
    for (const b of BLOCKS) {
      if (b.step.type === "breath") { expect(techniques.has(b.step.technique), b.id).toBe(true); expect(b.step.technique).not.toBe("power"); }
      if (b.step.type === "move") expect(routines.has(b.step.routine), b.id).toBe(true);
    }
  });
  it("puts one listening session last and caps the length", () => {
    expect(orderBlocks(["l-relax", "b-slow", "l-sleep", "m-desk", "nope"])).toEqual(["b-slow", "m-desk", "l-sleep"]);
    expect(orderBlocks(BLOCKS.map((b) => b.id)).length).toBe(MAX_BLOCKS);
    expect(ritualProblems({ name: "", blocks: ["b-slow", "l-relax"] })).toEqual(["Give it a name.", "Pick at least two steps."]);
    expect(ritualProblems({ name: "Mine", blocks: ["b-slow", "m-desk"] })).toEqual([]);
  });
  it("applies the same safety swaps as built-in routines", () => {
    const c = toCombo({ id: "mine-1", name: "Mine", when: "any", blocks: ["b-box", "m-wake", "m-bed"] });
    const none = Object.fromEntries(Object.keys(flags([])).map((k) => [k, false])) as ReturnType<typeof flags>;
    expect(resolveSteps(c, none).map((s) => (s.type === "breath" ? s.technique : s.type === "move" ? s.routine : s.type))).toEqual(["box", "wake", "bedtime"]);
    const careful = { ...none, breathHoldCare: true, seated: true };
    expect(resolveSteps(c, careful).map((s) => (s.type === "breath" ? s.technique : s.type === "move" ? s.routine : s.type))).toEqual(["calm", "desk", "chair"]);
  });
});

describe("guided journal", () => {
  const entries = [
    { day: "2026-01-20", prompt: "Three good things", lines: ["Sun on the walk", "Tea with Ana"] },
    { day: "2026-02-20", prompt: "What mattered most today?", lines: ["Finished the garden bed"] },
    { day: "2026-03-05", prompt: "Whatever is on your mind", lines: ["Long day, glad it's over"] },
    { day: "2026-03-20", prompt: "What mattered most today?", lines: ["A walk with Ana"] },
  ];
  it("offers a different prompt each day and cycles", () => {
    expect(promptFor("2026-03-20").id).not.toBe(promptFor("2026-03-21").id);
    expect(promptFor("2026-03-20").id).toBe(promptFor("2026-04-02").id);
    expect(JSON.stringify(JOURNAL_PROMPTS)).not.toMatch(/\bcalm\b/i);
  });
  it("groups entries by month, newest first, and keeps their stored position", () => {
    const m = lookBack(entries);
    expect(m.map((x) => x.label)).toEqual(["March 2026", "February 2026", "January 2026"]);
    expect(m[0].entries.map((e) => e.index)).toEqual([3, 2]);
  });
  it("searches across prompts and text", () => {
    expect(lookBack(entries, "ana").flatMap((m) => m.entries.map((e) => e.index))).toEqual([3, 0]);
    expect(lookBack(entries, "ana walk").flatMap((m) => m.entries.map((e) => e.index))).toEqual([3, 0]);
    expect(lookBack(entries, "zebra")).toEqual([]);
  });
  it("finds entries from this day in earlier months and counts what's been written", () => {
    expect(onThisDay(entries, "2026-03-20").map((e) => e.day)).toEqual(["2026-02-20", "2026-01-20"]);
    expect(journalStats(entries)).toEqual({ entries: 4, days: 4, words: 20 });
  });
});

describe("lessons are findable", () => {
  it("puts every lesson from every library in search, with a link that opens it", async () => {
    const { searchIndex } = await import("../rooted/globalSearch");
    const hits = searchIndex().filter((h) => h.kind === "Lesson");
    for (const [name, lessons] of LIBS) for (const l of lessons) {
      const h = hits.find((x) => x.id === `Lesson:${l.id}`);
      expect(h, l.id).toBeTruthy();
      expect(h!.to).toBe(`/${name}?lesson=${l.id}#lessons`);
    }
  });
});
