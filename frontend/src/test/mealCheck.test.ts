import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { toFoods, type FoodData } from "../rooted/foodDb";
import { matchFood, BLOOD_CLAIMS, BLOOD_FINDING, MEAL_GOALS, ageCheck, bringsOf, checkIngredient, goalResults, splitIngredients, traitsOf } from "../rooted/mealCheck";

const foods = toFoods(JSON.parse(readFileSync("src/data/foods.json", "utf8")) as FoodData);
const check = (t: string) => checkIngredient(t, matchFood(foods, t));

describe("meal check: ingredients", () => {
  it("splits what someone typed into ingredients", () => {
    expect(splitIngredients("rice, black beans; salsa\n- avocado\n2. Rice")).toEqual(["rice", "black beans", "salsa", "avocado"]);
    expect(splitIngredients("  ")).toEqual([]);
  });
  it("matches everyday foods and reports what they are rich in", () => {
    const spinach = check("spinach");
    expect(spinach.match).toMatch(/spinach/i);
    expect(spinach.brings.some((b) => b.key === "k")).toBe(true);
    expect(spinach.traits).toContain("leafy");
    const lentils = check("lentils");
    expect(lentils.traits).toEqual(expect.arrayContaining(["legume"]));
    const chicken = check("chicken breast");
    expect(chicken.traits).toContain("protein");
    for (const b of spinach.brings) expect(b.pct).toBeGreaterThanOrEqual(20);
  });
  it("matches staples to the plain food, not to a dish that contains the word", () => {
    const want: Record<string, RegExp> = {
      "olive oil": /^Oil, olive/, oatmeal: /^Oats/, salmon: /^Fish, salmon/, eggs: /^Egg, whole/, potato: /^Potatoes/, potatoes: /^Potatoes/, tortilla: /^Tortillas/, bread: /^Bread/, tofu: /^Tofu, raw/,
      "2 cups chopped spinach": /^Spinach, raw/, "black beans": /^Beans, black/, "chicken breast": /^Chicken/, "brown rice": /^Rice, brown/, bananas: /^Bananas/, "Greek yogurt": /^Yogurt, Greek/, lentils: /^Lentils/,
      strawberries: /^Strawberries/, bacon: /^Pork, cured, bacon/, coffee: /^Beverages, coffee, brewed/, "dark chocolate": /^Chocolate, dark/, "soy sauce": /^Soy sauce/, tomatoes: /^Tomatoes/, "sweet potato": /^Sweet potato/, quinoa: /^Quinoa/, kale: /^Kale/, almonds: /^Nuts, almonds/,
    };
    for (const [typed, re] of Object.entries(want)) expect(matchFood(foods, typed)?.name ?? "none", typed).toMatch(re);
    expect(matchFood(foods, "xyzzy sauce of legend")).toBeUndefined();
    expect(matchFood(foods, "   ")).toBeUndefined();
  });
  it("still recognises ingredients that aren't in the database, by name", () => {
    const c = checkIngredient("cold brew coffee");
    expect(c.match).toBeUndefined();
    expect(c.brings).toEqual([]);
    expect(c.traits).toContain("caffeine");
    expect(traitsOf("red wine")).toContain("alcohol");
    expect(traitsOf("bacon")).toContain("processedmeat");
    expect(traitsOf("blueberries")).not.toContain("addedsugar");
  });
  it("never reports a nutrient below the 'high' threshold", () => {
    for (const f of foods.slice(0, 400)) for (const b of bringsOf(f)) expect(b.pct).toBeGreaterThanOrEqual(20);
  });
});

describe("meal check: goals, age and blood type", () => {
  const meal = ["chicken breast", "brown rice", "black beans", "spinach", "bacon", "coffee", "beer"].map(check);
  it("says what helps and what to watch for each goal, with sources", () => {
    const r = Object.fromEntries(goalResults(meal, ["strength", "focus", "energy", "sleep", "heart", "gut"]).map((x) => [x.goal, x]));
    expect(r.strength.helps.some((n) => n.trait === "protein" && n.ingredients.includes("chicken breast"))).toBe(true);
    expect(r.strength.watch.some((n) => n.trait === "alcohol")).toBe(true);
    expect(r.focus.helps.some((n) => n.trait === "leafy")).toBe(true);
    expect(r.sleep.watch.some((n) => n.trait === "caffeine")).toBe(true);
    expect(r.heart.watch.some((n) => n.trait === "processedmeat")).toBe(true);
    expect(r.gut.helps.length).toBeGreaterThan(0);
    for (const g of Object.values(r)) for (const n of [...g.helps, ...g.watch]) {
      expect(n.source.url).toMatch(/^https:\/\//);
      expect(n.ingredients.length).toBeGreaterThan(0);
    }
  });
  it("says so when nothing in the meal relates to a goal", () => {
    expect(goalResults([checkIngredient("water")], ["sleep"])[0].nothing).toBe(true);
    expect(goalResults(meal, [])).toEqual([]);
  });
  it("is honest that observational findings are weaker", () => {
    const focus = goalResults(meal, ["focus"])[0];
    expect(focus.helps.find((n) => n.trait === "leafy")!.evidence).toBe("Mixed");
    expect(MEAL_GOALS.find((g) => g.id === "focus")!.honest).toMatch(/No food makes you smarter/);
  });
  it("points out age priorities the meal covers and misses", () => {
    const a = ageCheck("71+", meal);
    expect(a.has.some((h) => h.label === "Protein")).toBe(true);
    expect(a.has.length + a.missing.length).toBe(4);
    expect(a.source.url).toMatch(/^https:/);
  });
  it("gives every blood type the same goal results and states the research plainly", () => {
    expect(Object.keys(BLOOD_CLAIMS)).toEqual(["O", "A", "B", "AB"]);
    for (const c of Object.values(BLOOD_CLAIMS)) expect(c).toMatch(/^The blood type diet says/);
    expect(BLOOD_FINDING).toMatch(/1,415/);
    expect(BLOOD_FINDING).toMatch(/1,455/);
    expect(BLOOD_FINDING).toMatch(/same result for every blood type/);
  });
  it("avoids cure language, energy counts and the word calm", () => {
    const text = (JSON.stringify(goalResults(meal, MEAL_GOALS.map((g) => g.id))) + JSON.stringify(MEAL_GOALS) + BLOOD_FINDING).toLowerCase();
    for (const bad of ["cure", "detox", "miracle", "calorie", "kcal", "superfood", "toxic", "lose weight"]) expect(text, bad).not.toContain(bad);
    expect(text).not.toMatch(/\bcalm\b/);
  });
});
