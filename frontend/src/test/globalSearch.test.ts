import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { searchEverything, searchIndex } from "../rooted/globalSearch";

const find = (q: string) => searchEverything(q, 50).flatMap((g) => g.hits);

describe("whole-app search", () => {
  it("indexes every kind of content with unique ids and real routes", () => {
    const idx = searchIndex();
    expect(idx.length).toBeGreaterThan(600);
    expect(new Set(idx.map((h) => h.id)).size).toBe(idx.length);
    const app = readFileSync("src/App.tsx", "utf8");
    const routes = [...app.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
    for (const h of idx) {
      const path = h.to.split(/[?#]/)[0];
      const ok = routes.some((r) => r === path || (r.includes(":") && new RegExp("^" + r.replace(/:[^/]+/g, "[^/]+") + "$").test(path)));
      expect(ok, `${h.id} -> ${h.to}`).toBe(true);
    }
  });
  it("finds things across sections", () => {
    expect(find("lentil").some((h) => h.kind === "Recipe")).toBe(true);
    expect(find("box").some((h) => h.kind === "Breathing" && /box/i.test(h.title))).toBe(true);
    expect(find("dopamine").some((h) => h.kind === "Lesson")).toBe(true);
    expect(find("magnesium").length).toBeGreaterThan(0);
    expect(find("red 40").some((h) => h.kind === "Additive")).toBe(true);
    expect(find("unwind").some((h) => h.kind === "Ritual")).toBe(true);
    expect(find("japan").some((h) => h.kind === "Recipe")).toBe(true);
  });
  it("needs every word to match and ranks title matches first", () => {
    expect(find("lentil xyzzy")).toEqual([]);
    expect(find("")).toEqual([]);
    const r = searchEverything("resonance", 50).find((g) => g.kind === "Breathing")!.hits;
    expect(r[0].title.toLowerCase()).toContain("resonance");
  });
  it("ignores accents", () => {
    expect(find("pho").length).toBeGreaterThan(0);
    expect(find("jalapeno").length).toBe(find("jalapeño").length);
  });
});
