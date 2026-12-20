import { describe, expect, it } from "vitest";
import { MIND_DATA } from "../rooted/mindLessons";
import { FEELINGS, stepBackPrompts } from "../rooted/ReframeTool";

const L = MIND_DATA.lessons;
const prose = JSON.stringify([L.map((l) => [l.title, l.tagline, l.blocks]), MIND_DATA.myths, MIND_DATA.glossary]).toLowerCase();

describe("mind lessons", () => {
  it("covers reward, trauma, context, reappraisal, self-talk and limits", () => {
    expect(L.map((l) => l.id)).toEqual(["mind-prediction", "mind-wanting", "mind-threat", "mind-context", "mind-reappraisal", "mind-selftalk", "mind-limits"]);
    for (const l of L) {
      expect(l.blocks.length, l.id).toBeGreaterThanOrEqual(6);
      expect(l.blocks.some((b) => b.type === "fact"), l.id).toBe(true);
      expect(l.sources.length, l.id).toBeGreaterThanOrEqual(2);
      for (const s of l.sources) expect(s.url).toMatch(/^https:\/\//);
      expect(l.tryIt?.to, l.id).toMatch(/^(#reframe|\/support)$/);
    }
  });
  it("never blames the person, promises a cure or gives medical advice", () => {
    for (const bad of ["cures", "will cure", "heal your trauma", "just think positive", "your fault", "miracle", "guaranteed", "rewire your brain in"]) expect(prose, bad).not.toContain(bad);
    expect(prose).not.toMatch(/\bcalm\b/);
    expect(prose).toContain("not a weakness");
    expect(prose).toContain("988");
    expect(prose).toMatch(/clinician/);
  });
  it("labels animal research and points trauma toward real support", () => {
    const threat = JSON.stringify(L.find((l) => l.id === "mind-threat"));
    expect(threat).toMatch(/can't diagnose/);
    expect(L.find((l) => l.id === "mind-threat")!.tryIt!.to).toBe("/support");
    expect(JSON.stringify(L.find((l) => l.id === "mind-prediction"))).toMatch(/animals/);
    expect(JSON.stringify(L.find((l) => l.id === "mind-context"))).toMatch(/trained clinician/);
  });
});

describe("reframe tool", () => {
  it("writes the step-back questions to the person by name, or to a friend when there is no name", () => {
    expect(stepBackPrompts("Maya")[0]).toMatch(/^Maya, /);
    expect(stepBackPrompts("  ")[0]).toMatch(/^friend, /);
    expect(stepBackPrompts("Maya")).toHaveLength(3);
  });
  it("offers a range of feelings to name", () => {
    expect(FEELINGS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(FEELINGS).size).toBe(FEELINGS.length);
  });
});
