import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { draftProblems, draftToRecipe, fetchRecipe, minutesOf, parseRecipeHtml, parseRecipeText, splitAmount } from "../rooted/recipeImport";
import { toFoods, type FoodData } from "../rooted/foodDb";
import { checkIngredient, matchFood, mealTotals, parseAmount, splitIngredients } from "../rooted/mealCheck";
import { useItUp } from "../rooted/kitchen";
import { RECIPES, toListItem, dishListItems } from "../rooted/recipes";
import { scaleAmount } from "../rooted/scale";

const TEXT = `Grandma's Lentil Soup Recipe

Serves 6
Prep time: 15 minutes
Cook time: 45 min

Ingredients
- 2 cups brown lentils, rinsed
- 1 large onion, diced
- 3 cloves garlic
- 1 1/2 tsp cumin
- ½ cup olive oil
- Salt to taste

Instructions
1. Heat the oil and cook the onion until soft.
2. Add the garlic and cumin. Stir for one minute.
Step 3: Add lentils and 6 cups water. Simmer 40 minutes.

Notes
Freezes well.`;

describe("bringing in your own recipes", () => {
  it("reads a pasted recipe with headings", () => {
    const d = parseRecipeText(TEXT);
    expect(d.title).toBe("Grandma's Lentil Soup");
    expect(d.serves).toBe(6);
    expect(d.minutes).toBe(60);
    expect(d.ingredients).toEqual([
      { amount: "2 cups", name: "Brown lentils, rinsed" }, { amount: "1 large", name: "Onion, diced" }, { amount: "3 cloves", name: "Garlic" },
      { amount: "1 1/2 tsp", name: "Cumin" }, { amount: "½ cup", name: "Olive oil" }, { amount: "", name: "Salt to taste" },
    ]);
    expect(d.steps).toEqual(["Heat the oil and cook the onion until soft.", "Add the garlic and cumin. Stir for one minute.", "Add lentils and 6 cups water. Simmer 40 minutes."]);
    expect(draftProblems(d)).toEqual([]);
  });
  it("copes with a recipe that has no headings", () => {
    const d = parseRecipeText("Quick oats\n1 cup oats\n2 cups water\n1 banana\nBring the water to a boil and stir in the oats.\nCook for five minutes, then top with sliced banana.");
    expect(d.title).toBe("Quick oats");
    expect(d.ingredients.map((i) => i.name)).toEqual(["Oats", "Water", "Banana"]);
    expect(d.steps).toHaveLength(2);
  });
  it("says what's missing instead of saving half a recipe", () => {
    expect(draftProblems(parseRecipeText("Just a title"))).toEqual(["Add at least one ingredient.", "Add at least one step."]);
    expect(draftProblems(parseRecipeText(""))).toHaveLength(3);
  });
  it("splits amounts from names", () => {
    expect(splitAmount("200 g (7 oz) dark chocolate")).toEqual({ amount: "200 g (7 oz)", name: "Dark chocolate" });
    expect(splitAmount("2-3 tbsp of soy sauce")).toEqual({ amount: "2-3 tbsp", name: "Soy sauce" });
    expect(splitAmount("a pinch of salt")).toEqual({ amount: "a pinch", name: "Salt" });
    expect(splitAmount("Fresh basil")).toEqual({ amount: "", name: "Fresh basil" });
  });
  it("reads times", () => {
    expect(minutesOf("PT1H30M")).toBe(90);
    expect(minutesOf("PT45M")).toBe(45);
    expect(minutesOf("1 hr 15 min")).toBe(75);
    expect(minutesOf(undefined)).toBe(0);
  });
  it("reads the standard recipe block from a web page", () => {
    const ld = { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage" }, { "@type": ["Recipe"], name: "Chana &amp; Rice", recipeYield: ["4", "4 servings"], totalTime: "PT40M", recipeIngredient: ["1 can chickpeas", "1 cup basmati rice"], recipeInstructions: [{ "@type": "HowToSection", itemListElement: [{ "@type": "HowToStep", text: "Rinse the <b>rice</b>." }] }, { "@type": "HowToStep", text: "Simmer everything for 20 minutes." }] }] };
    const html = `<html><head><script type="application/ld+json">{bad json</script><script type="application/ld+json">${JSON.stringify(ld)}</script></head></html>`;
    const d = parseRecipeHtml(html, "https://www.example.com/chana")!;
    expect(d).toMatchObject({ title: "Chana & Rice", serves: 4, minutes: 40, sourceUrl: "https://www.example.com/chana" });
    expect(d.ingredients).toEqual([{ amount: "1 can", name: "Chickpeas" }, { amount: "1 cup", name: "Basmati rice" }]);
    expect(d.steps).toEqual(["Rinse the rice.", "Simmer everything for 20 minutes."]);
    expect(parseRecipeHtml("<html><body>No recipe here</body></html>")).toBeNull();
  });
  it("explains itself when a link can't be read, and never fetches a non-https address", async () => {
    await expect(fetchRecipe("javascript:alert(1)")).rejects.toThrow(/web link/);
    await expect(fetchRecipe("http://example.com/x")).rejects.toThrow(/web link/);
    await expect(fetchRecipe("https://example.com/x", () => Promise.reject(new TypeError("CORS")))).rejects.toThrow(/copy the recipe, and paste/);
    await expect(fetchRecipe("https://example.com/x", () => Promise.resolve(new Response("<html></html>")))).rejects.toThrow(/No recipe was found/);
  });
  it("makes a recipe that works everywhere the built-in ones do, and claims nothing about health", () => {
    const r = draftToRecipe(parseRecipeText(TEXT), "my-test");
    expect(r).toMatchObject({ id: "my-test", custom: true, serves: 6, minutes: 60, allergens: [], cautions: [] });
    expect(r.why).toEqual({ text: "", evidence: "None", sources: [] });
    expect(r.blurb).toBe("Your own recipe");
    expect(dishListItems(r, new Set(), [], 1)).toHaveLength(6);
    expect(scaleAmount(r.ingredients[0].amount, 2)).toMatch(/^4 cups/);
    expect(new Set(r.ingredients.map((i) => toListItem(i).id)).size).toBe(6);
    expect(draftToRecipe({ title: "X", serves: 0, minutes: 0, ingredients: [{ name: "a", amount: "" }], steps: ["b"], sourceUrl: "https://www.site.org/r" }).blurb).toBe("Your recipe, from site.org");
  });
});

const foods = toFoods(JSON.parse(readFileSync("src/data/foods.json", "utf8")) as FoodData);

describe("meal check with amounts", () => {
  it("reads weights exactly and counted foods approximately", () => {
    expect(parseAmount("150 g chicken breast")).toEqual({ food: "chicken breast", grams: 150 });
    expect(parseAmount("150g chicken breast")).toEqual({ food: "chicken breast", grams: 150 });
    expect(parseAmount("6 oz salmon")).toEqual({ food: "salmon", grams: 170 });
    expect(parseAmount("1/2 lb ground beef")).toEqual({ food: "ground beef", grams: 227 });
    expect(parseAmount("2 eggs")).toEqual({ food: "eggs", grams: 100, approx: true });
    expect(parseAmount("2 large eggs")).toMatchObject({ grams: 100, approx: true });
    expect(parseAmount("1 banana")).toMatchObject({ grams: 118, approx: true });
    expect(parseAmount("½ avocado")).toMatchObject({ grams: 75, approx: true });
  });
  it("doesn't guess a weight for cups and spoons, or when no amount is given", () => {
    expect(parseAmount("2 cups spinach")).toEqual({ food: "spinach" });
    expect(parseAmount("1 tbsp olive oil")).toEqual({ food: "olive oil" });
    expect(parseAmount("black beans")).toEqual({ food: "black beans" });
    expect(parseAmount("3 mystery things")).toEqual({ food: "mystery things" });
  });
  it("keeps amounts when splitting a list, and still strips list numbers", () => {
    expect(splitIngredients("150 g chicken breast, 2 eggs\n1. rice\n- 1,5 cups oats")).toEqual(["150 g chicken breast", "2 eggs", "rice", "1,5 cups oats"]);
  });
  it("scales nutrients to the amount and adds the meal up", () => {
    const typed = ["200 g chicken breast", "100 g black beans", "spinach"];
    const amounts = typed.map(parseAmount);
    const matched = amounts.map((a) => matchFood(foods, a.food));
    const items = typed.map((t, i) => checkIngredient(t, matched[i], amounts[i].grams, amounts[i].approx));
    const chicken = items[0];
    const per100 = chicken.brings.find((b) => b.key === "protein")!.pct;
    expect(chicken.forAmount!.find((b) => b.key === "protein")!.pct).toBeCloseTo(per100 * 2, -1);
    expect(items[2].forAmount).toBeUndefined();
    const t = mealTotals(items, matched);
    expect(t).toMatchObject({ counted: 2, of: 3, grams: 300 });
    expect(t.protein).toBeGreaterThan(55);
    expect(t.protein).toBeLessThan(85);
    expect(t.fiber).toBeGreaterThan(5);
    expect(t.rich.some((b) => b.key === "protein")).toBe(true);
    for (const b of t.rich) expect(b.pct).toBeGreaterThanOrEqual(20);
    expect(mealTotals([checkIngredient("rice")], [undefined])).toMatchObject({ counted: 0, of: 1, grams: 0, rich: [] });
  });
});

describe("use it up", () => {
  const withId = (name: RegExp) => { for (const r of RECIPES) for (const i of r.ingredients) if (name.test(i.name)) return toListItem(i).id; throw new Error(String(name)); };
  it("ranks recipes by how many of the foods to finish they use", () => {
    const spinach = withId(/spinach/i);
    const out = useItUp([], [spinach]);
    expect(out.length).toBeGreaterThan(0);
    for (const x of out) expect(x.uses).toEqual([spinach]);
    for (let i = 1; i < out.length; i++) expect(out[i - 1].missing.length).toBeLessThanOrEqual(out[i].missing.length);
    expect(out[0].missing.some((m) => m.id === spinach)).toBe(false); // a food to finish is one you have
  });
  it("prefers a recipe that finishes two things over one", () => {
    const r = RECIPES.find((x) => x.ingredients.length >= 4)!;
    const [a, b] = r.ingredients.map((i) => toListItem(i).id);
    const out = useItUp([], [a, b]);
    expect(out[0].uses.length).toBe(2);
    expect(out.every((x, i) => i === 0 || out[i - 1].uses.length >= x.uses.length)).toBe(true);
  });
  it("shows nothing when nothing is marked", () => {
    expect(useItUp(["anything"], [])).toEqual([]);
  });
});
