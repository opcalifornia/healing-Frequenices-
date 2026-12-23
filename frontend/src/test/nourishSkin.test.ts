import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { NOURISH_SKIN } from "../rooted/flags";

const page = readFileSync("src/pages/Nourish.tsx", "utf8");
const stall = readFileSync("src/pages/Stall.css", "utf8");
const aura = readFileSync("src/pages/NourishAura.css", "utf8");

describe("Nourish looks", () => {
  it("uses one of the two known looks", () => {
    expect(["aura", "stall"]).toContain(NOURISH_SKIN);
  });
  it("keeps the Market Stall design in the app so it can be switched back on", () => {
    expect(page).toContain('import "./Stall.css"');
    expect(page).toContain("stall__mast");
    expect(stall).toContain(".stall__mast");
    expect(stall).toContain(".stub");
    expect(stall.split("\n").length).toBeGreaterThan(200);
    expect(readFileSync("../docs/NOURISH_MARKET_STALL.md", "utf8")).toContain("NOURISH_SKIN");
  });
  it("keeps each look's rules from leaking into the other", () => {
    // Every aura rule is scoped to the aura skin or the aura page class.
    for (const rule of aura.split("}").map((r) => r.split("{")[0].trim()).filter((r) => r && !r.startsWith("/*") && !r.startsWith("@"))) {
      const sel = rule.replace(/\/\*[\s\S]*?\*\//g, "").trim();
      if (!sel) continue;
      for (const part of sel.split(",")) expect(part.trim(), part).toMatch(/nourish-aura|nourish--aura|^\.nourish__cta$/);
    }
    expect(page).toMatch(/STALL \? "stall" : "nourish-aura"/);
  });
});
