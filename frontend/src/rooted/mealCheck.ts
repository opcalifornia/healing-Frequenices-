import type { Strength } from "../learn/brainContent";
import type { Source } from "./pantryContent";
import { DAILY_VALUE, isEverydayFood, percentDV, searchFoods, type Food } from "./foodDb";

/**
 * Meal check: what each ingredient in a meal brings, and how it relates to a person's goals and age.
 *
 * Honesty rules for this file:
 * - Nutrient facts come from USDA data per 100 g. They describe the food, not the portion on the plate.
 * - Every goal statement carries an evidence rating and a source. Weak links are labelled weak.
 * - Blood type does not change any result, because studies found no evidence that it should. The tool shows what
 *   the blood type diet claims next to what research found.
 * - No energy counts and no body-size talk.
 */

export type MealGoal = "strength" | "focus" | "energy" | "sleep" | "heart" | "gut";
export const MEAL_GOALS: Array<{ id: MealGoal; label: string; honest: string }> = [
  { id: "strength", label: "Build strength", honest: "Food supports strength. Training is what builds it." },
  { id: "focus", label: "Sharper thinking", honest: "No food makes you smarter. Eating patterns over years are linked with how well thinking holds up." },
  { id: "energy", label: "Steady energy", honest: "This is about avoiding sharp rises and dips after eating." },
  { id: "sleep", label: "Better sleep", honest: "Timing matters more than any single food." },
  { id: "heart", label: "Heart health", honest: "The overall pattern across weeks matters more than one meal." },
  { id: "gut", label: "Gut health", honest: "Variety of plants and fibre is the best-supported lever." },
];

export type BloodType = "O" | "A" | "B" | "AB";
export type AgeBand = "14-18" | "19-30" | "31-50" | "51-70" | "71+";
export const AGE_BANDS: AgeBand[] = ["14-18", "19-30", "31-50", "51-70", "71+"];

/* ---------------- Sources ---------------- */
const MORTON: Source = { text: "Morton RW et al. Protein supplementation and resistance training: systematic review, meta-analysis and meta-regression. British Journal of Sports Medicine, 2018", url: "https://doi.org/10.1136/bjsports-2017-097608" };
const PARR: Source = { text: "Parr EB et al. Alcohol ingestion impairs maximal post-exercise rates of myofibrillar protein synthesis. PLoS ONE, 2014", url: "https://doi.org/10.1371/journal.pone.0088384" };
const MORRIS: Source = { text: "Morris MC et al. Nutrients and bioactives in green leafy vegetables and cognitive decline. Neurology, 2018", url: "https://doi.org/10.1212/WNL.0000000000004815" };
const MIND: Source = { text: "Morris MC et al. MIND diet slows cognitive decline with aging. Alzheimer's & Dementia, 2015", url: "https://doi.org/10.1016/j.jalz.2015.04.011" };
const REYNOLDS: Source = { text: "Reynolds A et al. Carbohydrate quality and human health. Lancet, 2019", url: "https://doi.org/10.1016/S0140-6736(18)31809-9" };
const AHA_SUGAR: Source = { text: "American Heart Association: Added sugars", url: "https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sugar/added-sugars" };
const AHA_SODIUM: Source = { text: "American Heart Association: How much sodium should I eat per day?", url: "https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/how-much-sodium-should-i-eat-per-day" };
const DRAKE: Source = { text: "Drake C et al. Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed. Journal of Clinical Sleep Medicine, 2013", url: "https://doi.org/10.5664/jcsm.3170" };
const FDA_CAFFEINE: Source = { text: "FDA: Spilling the beans, how much caffeine is too much?", url: "https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much" };
const PREDIMED: Source = { text: "Estruch R et al. Mediterranean diet with olive oil or nuts (PREDIMED). NEJM, 2018", url: "https://doi.org/10.1056/NEJMoa1800389" };
const RIMM: Source = { text: "Rimm EB et al. Seafood long-chain n-3 fatty acids and cardiovascular disease. AHA science advisory, Circulation, 2018", url: "https://doi.org/10.1161/CIR.0000000000000574" };
const PULSES: Source = { text: "Ha V et al. Effect of dietary pulse intake on LDL cholesterol: a meta-analysis. CMAJ, 2014", url: "https://doi.org/10.1503/cmaj.131727" };
const WHO_MEAT: Source = { text: "World Health Organization: Carcinogenicity of the consumption of red meat and processed meat", url: "https://www.who.int/news-room/questions-and-answers/item/cancer-carcinogenicity-of-the-consumption-of-red-meat-and-processed-meat" };
const WASTYK: Source = { text: "Wastyk HC et al. Gut-microbiota-targeted diets modulate human immune status. Cell, 2021", url: "https://doi.org/10.1016/j.cell.2021.06.019" };
const DGA: Source = { text: "Dietary Guidelines for Americans, 2020 to 2025", url: "https://www.dietaryguidelines.gov/" };
export const CUSACK: Source = { text: "Cusack L et al. Blood type diets lack supporting evidence: a systematic review. American Journal of Clinical Nutrition, 2013", url: "https://doi.org/10.3945/ajcn.113.058693" };
export const WANG: Source = { text: "Wang J et al. ABO genotype, 'blood-type' diet and cardiometabolic risk factors. PLoS ONE, 2014", url: "https://doi.org/10.1371/journal.pone.0084749" };

/* ---------------- Ingredient traits ---------------- */
export type Trait =
  | "protein" | "fiber" | "wholegrain" | "legume" | "leafy" | "berries" | "nuts" | "oliveoil" | "fish" | "fermented"
  | "caffeine" | "alcohol" | "addedsugar" | "salty" | "processedmeat" | "satfat";

const WORDS: Array<[Trait, RegExp]> = [
  ["leafy", /\b(spinach|kale|collard|chard|arugula|rocket|romaine|lettuce|bok choy|mustard greens|turnip greens|watercress)\b/i],
  ["berries", /\b(blueberr|strawberr|raspberr|blackberr|cranberr|berries)\w*/i],
  ["nuts", /\b(almond|walnut|pecan|cashew|pistachio|hazelnut|peanut|nuts?|chia|flax|pumpkin seed|sunflower seed|sesame|tahini)\w*/i],
  ["oliveoil", /\bolive oil\b/i],
  ["fish", /\b(salmon|sardine|mackerel|herring|trout|tuna|anchov|cod|tilapia|fish|shrimp|prawn|oyster|mussel)\w*/i],
  ["fermented", /\b(yogurt|yoghurt|kefir|kimchi|sauerkraut|miso|tempeh|kombucha|natto)\b/i],
  ["caffeine", /\b(coffee|espresso|matcha|green tea|black tea|energy drink|cola|yerba mate|cold brew)\b/i],
  ["alcohol", /\b(beer|wine|vodka|whisk(e)?y|rum|tequila|gin|sake|cocktail|liquor|champagne|cider)\b/i],
  ["processedmeat", /\b(bacon|sausage|ham|salami|pepperoni|hot dog|frankfurter|bologna|chorizo|jerky|deli meat|luncheon)\b/i],
  ["wholegrain", /\b(oats?|oatmeal|brown rice|quinoa|whole wheat|whole grain|wholemeal|barley|bulgur|farro|buckwheat|millet|rye)\b/i],
  ["legume", /\b(lentil|chickpea|black bean|kidney bean|pinto|white bean|cannellini|beans?|edamame|tofu|split pea|hummus|dal|dhal)\w*/i],
  ["addedsugar", /\b(sugar|syrup|soda|candy|frosting|icing|donut|doughnut|cookie|cake|ice cream|sweetened|jam|jelly|caramel|chocolate bar)\b/i],
];

export interface Bring { key: string; label: string; pct: number }
export interface IngredientCheck {
  text: string;
  /** The USDA food it was matched to, if any. */
  match?: string;
  /** Nutrients it is rich in per 100 g, as a share of the Daily Value. */
  brings: Bring[];
  traits: Trait[];
  /** Weight of this ingredient in the meal, when the person gave an amount. */
  grams?: number;
  approx?: boolean;
  /** Share of the Daily Value in the amount given (not per 100 g). */
  forAmount?: Bring[];
  per100?: { protein: number; fiber: number };
}

const LABEL: Record<string, string> = {
  protein: "Protein", fiber: "Fibre", a: "Vitamin A", c: "Vitamin C", d: "Vitamin D", e: "Vitamin E", k: "Vitamin K", b1: "Thiamin (B1)", b2: "Riboflavin (B2)", b3: "Niacin (B3)", b6: "Vitamin B6",
  folate: "Folate", b12: "Vitamin B12", choline: "Choline", ca: "Calcium", mg: "Magnesium", k_: "Potassium", fe: "Iron", zn: "Zinc", se: "Selenium",
};

/** Nutrients at 20% of the Daily Value or more per 100 g ("high" on a food label), best first. */
export function bringsOf(f: Food, limit = 5): Bring[] {
  return Object.keys(LABEL)
    .map((key) => ({ key, label: LABEL[key], pct: percentDV(key, f.n[key]) ?? 0 }))
    .filter((b) => b.pct >= 20)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, limit);
}

export function traitsOf(text: string, f?: Food): Trait[] {
  const out = new Set<Trait>();
  for (const [t, re] of WORDS) if (re.test(text)) out.add(t);
  if (f) {
    const n = f.n;
    if ((n.protein ?? 0) >= 12) out.add("protein");
    if ((n.fiber ?? 0) >= 5) out.add("fiber");
    if ((n.na ?? 0) >= 600) out.add("salty");
    if ((n.sat ?? 0) >= 5 && !out.has("nuts") && !out.has("fish")) out.add("satfat");
    if ((n.sugars ?? 0) >= 25 && /^(Sweets|Beverages|Baked Products|Breakfast Cereals|Snacks)$/.test(f.cat)) out.add("addedsugar");
    if (f.cat === "Sausages and Luncheon Meats") out.add("processedmeat");
    if (f.cat === "Legumes and Legume Products") out.add("legume");
  }
  // A whole fruit or plain dairy that happens to contain the word shouldn't count as added sugar.
  if (out.has("berries") && !/jam|jelly|syrup|sweetened/i.test(text)) out.delete("addedsugar");
  return [...out];
}

/* ---------------- Amounts ---------------- */

const GRAMS: Record<string, number> = { g: 1, gram: 1, grams: 1, kg: 1000, oz: 28.35, ounce: 28.35, ounces: 28.35, lb: 453.6, lbs: 453.6, pound: 453.6, pounds: 453.6, ml: 1, l: 1000 };
/** Typical weights for foods people count instead of weigh (USDA standard portions, rounded). */
const EACH: Array<[RegExp, number]> = [
  [/\beggs?\b/, 50], [/\bbananas?\b/, 118], [/\bapples?\b/, 182], [/\boranges?\b/, 131], [/\bavocados?\b/, 150], [/\btomato(?:es)?\b/, 123],
  [/\bsweet potato(?:es)?\b/, 130], [/\bpotato(?:es)?\b/, 173], [/\bcarrots?\b/, 61], [/\bonions?\b/, 110], [/\bslices? (?:of )?(?:bread|toast)\b|\b(?:bread|toast) slices?\b/, 30],
  [/\btortillas?\b/, 30], [/\bcloves? (?:of )?garlic\b|\bgarlic cloves?\b/, 3], [/\blemons?\b/, 58], [/\bbell peppers?\b|\bpeppers?\b/, 119],
];
const FRACTION: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const numberOf = (s: string): number => {
  const t = s.trim();
  if (FRACTION[t]) return FRACTION[t];
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(t);
  if (mixed) return +mixed[1] + +mixed[2] / +mixed[3];
  const frac = /^(\d+)\/(\d+)$/.exec(t);
  if (frac) return +frac[1] / +frac[2];
  return Number(t.replace(",", "."));
};

export interface Amount {
  /** The food without the amount, for matching. */
  food: string;
  grams?: number;
  /** True when the weight is a typical size for a counted food, not something the person weighed. */
  approx?: boolean;
}

/**
 * "150 g chicken breast" -> 150 g. "2 eggs" -> about 100 g. Cups and spoons are left without a weight, because a
 * cup of spinach and a cup of rice weigh very different amounts.
 */
export function parseAmount(text: string): Amount {
  const t = text.trim();
  const m = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|[¼½¾⅓⅔])\s*([a-zA-Z]+\.?)?\s+(?:of\s+)?(.+)$/.exec(t);
  if (!m) return { food: t };
  const n = numberOf(m[1]);
  const unit = (m[2] ?? "").toLowerCase().replace(/\.$/, "");
  if (!Number.isFinite(n) || n <= 0) return { food: t };
  if (unit && GRAMS[unit]) return { food: m[3].trim(), grams: Math.round(n * GRAMS[unit]) };
  if (unit && /^(cups?|c|tbsp|tbsps|tablespoons?|tsp|tsps|teaspoons?|handfuls?|pinch|cans?|bunch)$/.test(unit)) return { food: m[3].trim() };
  // No unit ("2 eggs"), or the "unit" was really the start of the food's name ("2 large eggs", "1 banana").
  const food = `${m[2] ?? ""} ${m[3]}`.trim();
  const each = EACH.find(([re]) => re.test(food.toLowerCase()));
  return each ? { food, grams: Math.round(n * each[1]), approx: true } : { food };
}

export function checkIngredient(text: string, f?: Food, grams?: number, approx?: boolean): IngredientCheck {
  const brings = f ? bringsOf(f) : [];
  return {
    text: text.trim(), match: f?.name, brings, traits: traitsOf(text, f), grams, approx,
    // For the amount given: the same nutrients, scaled from "per 100 g" to what's actually on the plate.
    forAmount: f && grams ? Object.keys(LABEL).map((key) => ({ key, label: LABEL[key], pct: Math.round((percentDV(key, f.n[key]) ?? 0) * grams / 100) })).filter((b) => b.pct >= 5).sort((a, b) => b.pct - a.pct).slice(0, 5) : undefined,
    per100: f ? { protein: f.n.protein ?? 0, fiber: f.n.fiber ?? 0 } : undefined,
  };
}

export interface MealTotals {
  /** How many ingredients had both an amount and a match, out of all of them. */
  counted: number;
  of: number;
  grams: number;
  protein: number;
  fiber: number;
  /** Nutrients the whole meal adds up to at least a fifth of a day's worth of. */
  rich: Bring[];
}

/** What the whole meal adds up to, counting only ingredients with an amount. Honest about what was left out. */
export function mealTotals(items: IngredientCheck[], foods: Array<Food | undefined>): MealTotals {
  const sums: Record<string, number> = {};
  let grams = 0, protein = 0, fiber = 0, counted = 0;
  items.forEach((it, i) => {
    const f = foods[i];
    if (!f || !it.grams) return;
    counted++;
    grams += it.grams;
    protein += ((f.n.protein ?? 0) * it.grams) / 100;
    fiber += ((f.n.fiber ?? 0) * it.grams) / 100;
    for (const key of Object.keys(LABEL)) sums[key] = (sums[key] ?? 0) + ((percentDV(key, f.n[key]) ?? 0) * it.grams) / 100;
  });
  const rich = Object.keys(sums).map((key) => ({ key, label: LABEL[key], pct: Math.round(sums[key]) })).filter((b) => b.pct >= 20).sort((a, b) => b.pct - a.pct).slice(0, 8);
  return { counted, of: items.length, grams: Math.round(grams), protein: Math.round(protein), fiber: Math.round(fiber), rich };
}

/** "rice, black beans; salsa\navocado" -> ["rice", "black beans", "salsa", "avocado"] */
export function splitIngredients(input: string): string[] {
  const seen = new Set<string>();
  return input.split(/[;\n]+|(?<!\d),|,(?!\d)/).map((s) => s.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "").trim()).filter((s) => s.length > 1 && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())).slice(0, 30);
}

/* ---------------- Goal rules ---------------- */
export interface GoalNote {
  goal: MealGoal;
  effect: "helps" | "watch";
  trait: Trait;
  text: string;
  evidence: Strength;
  source: Source;
}

const RULES: GoalNote[] = [
  { goal: "strength", effect: "helps", trait: "protein", evidence: "Strong", source: MORTON, text: "Protein is the building material for muscle. Across 49 trials, extra protein added to the strength and muscle gained from resistance training, up to a total of about 1.6 g per kg of body weight a day. More than that added nothing." },
  { goal: "strength", effect: "watch", trait: "alcohol", evidence: "Weak", source: PARR, text: "In a small study of 8 active men, a heavy amount of alcohol after training lowered muscle rebuilding, even when taken with protein. The amount was large, so a single drink may differ." },
  { goal: "focus", effect: "helps", trait: "leafy", evidence: "Mixed", source: MORRIS, text: "In a study of 960 older adults, about one serving of leafy greens a day was linked with slower decline in thinking. It was observational, so it shows a link, not proof." },
  { goal: "focus", effect: "helps", trait: "berries", evidence: "Mixed", source: MIND, text: "Berries are part of the MIND eating pattern, which was linked with slower decline in thinking in older adults. The evidence is observational." },
  { goal: "focus", effect: "helps", trait: "fish", evidence: "Mixed", source: MIND, text: "Fish is part of the MIND eating pattern, which was linked with slower decline in thinking in older adults. The evidence is observational." },
  { goal: "focus", effect: "helps", trait: "nuts", evidence: "Mixed", source: MIND, text: "Nuts are part of the MIND eating pattern, which was linked with slower decline in thinking in older adults. The evidence is observational." },
  { goal: "focus", effect: "helps", trait: "caffeine", evidence: "Moderate", source: FDA_CAFFEINE, text: "Caffeine makes most people feel more alert for a few hours. Up to about 400 mg a day is not generally linked with harm for most healthy adults. It is a short-term lift, not a change in ability." },
  { goal: "energy", effect: "helps", trait: "fiber", evidence: "Moderate", source: REYNOLDS, text: "Fibre slows how fast a meal reaches your blood, which tends to mean a gentler rise and fall afterwards." },
  { goal: "energy", effect: "helps", trait: "wholegrain", evidence: "Moderate", source: REYNOLDS, text: "Whole grains keep their fibre, so they are digested more slowly than refined grains." },
  { goal: "energy", effect: "helps", trait: "legume", evidence: "Moderate", source: REYNOLDS, text: "Beans and lentils combine fibre and protein, which makes for a slower, steadier meal." },
  { goal: "energy", effect: "watch", trait: "addedsugar", evidence: "Moderate", source: AHA_SUGAR, text: "Added sugar is absorbed quickly. The American Heart Association suggests keeping it low. Pairing it with fibre or protein softens the rise." },
  { goal: "sleep", effect: "watch", trait: "caffeine", evidence: "Moderate", source: DRAKE, text: "In one study, caffeine taken even 6 hours before bed cut sleep by more than an hour. If this meal is in the afternoon or evening, consider leaving it out." },
  { goal: "heart", effect: "helps", trait: "fiber", evidence: "Strong", source: REYNOLDS, text: "Higher fibre intake is linked with lower rates of heart disease across many studies and trials." },
  { goal: "heart", effect: "helps", trait: "legume", evidence: "Moderate", source: PULSES, text: "Eating beans, lentils and chickpeas regularly lowered LDL cholesterol in a pooled analysis of trials." },
  { goal: "heart", effect: "helps", trait: "oliveoil", evidence: "Strong", source: PREDIMED, text: "In a large trial, a Mediterranean-style diet with extra-virgin olive oil lowered major heart events compared with a lower-fat diet." },
  { goal: "heart", effect: "helps", trait: "nuts", evidence: "Strong", source: PREDIMED, text: "In a large trial, a Mediterranean-style diet with nuts lowered major heart events compared with a lower-fat diet." },
  { goal: "heart", effect: "helps", trait: "fish", evidence: "Moderate", source: RIMM, text: "The American Heart Association advises one to two seafood meals a week, especially in place of less healthy foods." },
  { goal: "heart", effect: "watch", trait: "salty", evidence: "Strong", source: AHA_SODIUM, text: "This ingredient is high in sodium per 100 g. The American Heart Association advises no more than 2,300 mg of sodium a day, and ideally less for most adults." },
  { goal: "heart", effect: "watch", trait: "processedmeat", evidence: "Strong", source: WHO_MEAT, text: "The World Health Organization classifies processed meat as a cause of bowel cancer, with risk rising with the amount eaten. Worth keeping occasional." },
  { goal: "heart", effect: "watch", trait: "satfat", evidence: "Moderate", source: DGA, text: "This ingredient is high in saturated fat per 100 g. The Dietary Guidelines advise keeping saturated fat under a tenth of what you eat." },
  { goal: "gut", effect: "helps", trait: "fiber", evidence: "Strong", source: REYNOLDS, text: "Fibre feeds gut bacteria and keeps things moving. Most people eat well under the 25 to 29 g a day linked with the best outcomes." },
  { goal: "gut", effect: "helps", trait: "legume", evidence: "Moderate", source: REYNOLDS, text: "Beans and lentils are among the richest everyday sources of fibre." },
  { goal: "gut", effect: "helps", trait: "fermented", evidence: "Moderate", source: WASTYK, text: "In a 10-week trial, eating more fermented foods increased the variety of gut bacteria and lowered markers of inflammation." },
];

export interface GoalResult {
  goal: MealGoal;
  helps: Array<GoalNote & { ingredients: string[] }>;
  watch: Array<GoalNote & { ingredients: string[] }>;
  /** Nothing in the meal relates to this goal either way. */
  nothing: boolean;
}

/** For each chosen goal, which ingredients help and which to watch, grouped so one statement lists all its ingredients. */
export function goalResults(items: IngredientCheck[], goals: MealGoal[]): GoalResult[] {
  return goals.map((goal) => {
    const notes = RULES.filter((r) => r.goal === goal)
      .map((r) => ({ ...r, ingredients: items.filter((i) => i.traits.includes(r.trait)).map((i) => i.text) }))
      .filter((r) => r.ingredients.length > 0);
    const helps = notes.filter((n) => n.effect === "helps");
    const watch = notes.filter((n) => n.effect === "watch");
    return { goal, helps, watch, nothing: notes.length === 0 };
  });
}

/* ---------------- Age ---------------- */
export interface AgeNote { band: AgeBand; text: string; keys: string[]; source: Source }
const AGE_NOTES: Record<AgeBand, { text: string; keys: string[] }> = {
  "14-18": { text: "Teen years are when bone is built fastest. Calcium, vitamin D and iron are the nutrients teenagers most often fall short on.", keys: ["ca", "d", "fe"] },
  "19-30": { text: "Most adults fall short on fibre, potassium, calcium and vitamin D.", keys: ["fiber", "k_", "ca", "d"] },
  "31-50": { text: "Most adults fall short on fibre, potassium, calcium and vitamin D.", keys: ["fiber", "k_", "ca", "d"] },
  "51-70": { text: "From midlife, protein and vitamin B12 matter more: the body absorbs B12 less well and holds on to muscle less easily. Calcium and vitamin D support bone.", keys: ["protein", "b12", "ca", "d"] },
  "71+": { text: "Older adults often eat too little protein, and absorb vitamin B12 less well. Calcium and vitamin D support bone.", keys: ["protein", "b12", "ca", "d"] },
};

/** What matters most at this age, and which of those nutrients this meal has a rich source of. */
export function ageCheck(band: AgeBand, items: IngredientCheck[]): { text: string; has: Array<{ label: string; from: string[] }>; missing: string[]; source: Source } {
  const note = AGE_NOTES[band];
  const has: Array<{ label: string; from: string[] }> = [];
  const missing: string[] = [];
  for (const k of note.keys) {
    const from = items.filter((i) => i.brings.some((b) => b.key === k) || (k === "protein" && i.traits.includes("protein")) || (k === "fiber" && i.traits.includes("fiber"))).map((i) => i.text);
    if (from.length) has.push({ label: LABEL[k], from });
    else missing.push(LABEL[k]);
  }
  return { text: note.text, has, missing, source: DGA };
}

/* ---------------- Blood type ---------------- */
export const BLOOD_CLAIMS: Record<BloodType, string> = {
  O: "The blood type diet says type O should eat a high-protein diet with plenty of meat and fish, and cut back on grains, beans and dairy.",
  A: "The blood type diet says type A should eat a mostly vegetarian diet: vegetables, fruit, beans and whole grains, with little meat or dairy.",
  B: "The blood type diet says type B can eat a varied diet including dairy, and should avoid chicken, corn, wheat, lentils and tomatoes.",
  AB: "The blood type diet says type AB should mix the A and B plans: seafood, tofu, dairy and greens, and less red meat.",
};
export const BLOOD_FINDING =
  "A systematic review screened 1,415 studies and found none showing that eating for your blood type improves health. A study of 1,455 people found the plant-heavy \"type A\" diet was linked with better health markers in everyone who followed it, whatever their blood type. So this tool gives the same result for every blood type.";
export const BLOOD_REAL = "Blood type does matter for blood transfusions and pregnancy care. It just doesn't tell you what to eat.";

export const DV_NOTE = `Percentages are of the adult Daily Value per 100 g of the food (for example, ${DAILY_VALUE.protein} g protein, ${DAILY_VALUE.fiber} g fibre). They describe the food, not your portion.`;

/* ---------------- Matching what someone typed to a food ---------------- */

/** Everyday names mapped to the plain version of that food in the USDA data, so "olive oil" isn't matched to anchovies in olive oil. */
const ALIAS: Record<string, string> = {
  "olive oil": "Oil, olive, salad or cooking", oil: "Oil, olive, salad or cooking",
  oat: "Oats, whole grain, rolled, old fashioned", oatmeal: "Oats, whole grain, rolled, old fashioned", "rolled oat": "Oats, whole grain, rolled, old fashioned", porridge: "Oats, whole grain, rolled, old fashioned",
  salmon: "Fish, salmon, sockeye, raw", tuna: "Fish, tuna, fresh, yellowfin, raw", shrimp: "Crustaceans, shrimp, cooked", prawn: "Crustaceans, shrimp, cooked",
  egg: "Egg, whole, raw, fresh", bread: "Bread, wheat", "whole wheat bread": "Bread, whole-wheat, prepared from recipe", "white bread": "Bread, white wheat", toast: "Bread, wheat, toasted",
  potato: "Potatoes, flesh and skin, raw", "sweet potato": "Sweet potato, cooked, boiled, without skin",
  tortilla: "Tortillas, ready-to-bake or -fry, corn", "corn tortilla": "Tortillas, ready-to-bake or -fry, corn", "flour tortilla": "Tortillas, ready-to-bake or -fry, flour, refrigerated",
  tofu: "Tofu, raw, firm, prepared with calcium sulfate", tempeh: "Tempeh", hummus: "Hummus, commercial",
  pasta: "Pasta, cooked, enriched, without added salt", spaghetti: "Pasta, cooked, enriched, without added salt", noodle: "Pasta, cooked, enriched, without added salt",
  spinach: "Spinach, raw", kale: "Kale, raw", broccoli: "Broccoli, raw", carrot: "Carrots, raw", onion: "Onions, raw", garlic: "Garlic, raw", tomato: "Tomatoes, red, ripe, raw, year round average",
  lettuce: "Lettuce, cos or romaine, raw", cucumber: "Cucumber, with peel, raw", mushroom: "Mushrooms, white, raw", "bell pepper": "Peppers, sweet, red, raw", pepper: "Peppers, sweet, red, raw", corn: "Corn, sweet, yellow, raw",
  banana: "Bananas, raw", apple: "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)", orange: "Oranges, raw, all commercial varieties", strawberry: "Strawberries, raw", blueberry: "Blueberries, raw", avocado: "Avocados, raw, all commercial varieties",
  rice: "Rice, white, medium-grain, enriched, cooked", "white rice": "Rice, white, medium-grain, enriched, cooked", "brown rice": "Rice, brown, long grain, unenriched, raw", quinoa: "Quinoa, cooked",
  "black bean": "Beans, black, mature seeds, cooked, boiled, with salt", bean: "Beans, black, mature seeds, cooked, boiled, with salt", lentil: "Lentils, mature seeds, cooked, boiled, with salt",
  chickpea: "Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, with salt", "garbanzo bean": "Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, with salt",
  chicken: "Chicken, broilers or fryers, breast, meat only, cooked, roasted", "chicken breast": "Chicken, broilers or fryers, breast, meat only, cooked, roasted",
  beef: "Beef, ground, unspecified fat content, cooked", "ground beef": "Beef, ground, unspecified fat content, cooked", steak: "Beef, tenderloin steak, raw", turkey: "Turkey, Ground, cooked", "ground turkey": "Turkey, Ground, cooked",
  milk: "Milk, whole, 3.25% milkfat, with added vitamin D", yogurt: "Yogurt, plain, whole milk", yoghurt: "Yogurt, plain, whole milk", "greek yogurt": "Yogurt, Greek, plain, nonfat",
  cheese: "Cheese, cheddar", "cheddar cheese": "Cheese, cheddar", cheddar: "Cheese, cheddar", parmesan: "Cheese, parmesan, hard", butter: "Butter, salted",
  almond: "Nuts, almonds, whole, raw", walnut: "Nuts, walnuts, English, halves, raw", "chia seed": "Seeds, chia seeds, dried", chia: "Seeds, chia seeds, dried", "peanut butter": "Peanut butter, creamy",
  honey: "Honey", sugar: "Sugars, granulated", salsa: "Sauce, salsa, ready-to-serve", beer: "Alcoholic beverage, beer, regular, all", wine: "Alcoholic beverage, wine, table, all", "red wine": "Alcoholic beverage, wine, table, red",
  "green tea": "Beverages, tea, green, brewed, regular", tea: "Beverages, tea, black, brewed, prepared with tap water", "black tea": "Beverages, tea, black, brewed, prepared with tap water",
  coffee: "Beverages, coffee, brewed, prepared with tap water", espresso: "Beverages, coffee, brewed, espresso, restaurant-prepared",
  bacon: "Pork, cured, bacon, cooked, baked", sausage: "Pork sausage, link/patty, unprepared", ham: "Ham, sliced, restaurant", pork: "Pork, ground, raw", lamb: "Lamb, ground, cooked, broiled",
  cod: "Fish, cod, Atlantic, raw", sardine: "Fish, sardine, Atlantic, canned in oil, drained solids with bone", "dark chocolate": "Chocolate, dark, 70-85% cacao solids", chocolate: "Chocolate, dark, 60-69% cacao solids",
  cream: "Cream, heavy", mayonnaise: "Salad dressing, mayonnaise, light", mayo: "Salad dressing, mayonnaise, light", "soy sauce": "Soy sauce made from soy and wheat (shoyu)", ketchup: "Catsup",
  lemon: "Lemons, raw, without peel", "lemon juice": "Lemon juice, raw", ginger: "Ginger root, raw", "coconut milk": "Nuts, coconut milk, canned (liquid expressed from grated meat and water)", flour: "Flour, wheat, all-purpose, enriched, bleached",
  cauliflower: "Cauliflower, raw", zucchini: "Squash, summer, zucchini, includes skin, raw", pea: "Peas, green, raw", celery: "Celery, raw", cabbage: "Cabbage, raw", mango: "Mangos, raw", grape: "Grapes, red, seedless, raw",
  pineapple: "Pineapple, raw", salt: "Salt, table", vinegar: "Vinegar, cider",
};

const singular = (w: string) => (w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.endsWith("oes") ? w.slice(0, -2) : w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
const tidy = (s: string) => s.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z ]+/g, " ").replace(/\b(fresh|organic|chopped|diced|sliced|minced|grated|shredded|cooked|raw|large|small|medium|of|a|an|the|cup|cups|tbsp|tsp|g|oz|lb|handful|pinch|some)\b/g, " ").replace(/\s+/g, " ").trim();
const ODD = /breaded|nugget|cookie|chips?\b|pancake|canned in|\bfried\b|puffs?\b|candied|glazed|imitation|babyfood|dessert|\bpie\b|\bcake\b|\bbar\b|\bsoup\b|\bmix\b|dehydrated|powder|\bjuice\b|\bflour\b|\bbran\b|sausage|salad\b|\byolk\b|\bwhite\b.*egg|dried|sprouted|meatless|leaves|smoked/i;

/** The plainest everyday food in the database for what someone typed, or nothing when there is no sensible match. */
export function matchFood(foods: Food[], text: string): Food | undefined {
  const q = tidy(text).split(" ").map(singular).join(" ");
  if (!q) return undefined;
  const alias = ALIAS[q] ?? ALIAS[q.split(" ").slice(-2).join(" ")] ?? (q.split(" ").length > 1 ? undefined : ALIAS[q]);
  if (alias) {
    const hit = foods.find((f) => f.name === alias) ?? foods.find((f) => f.name.startsWith(alias));
    if (hit) return hit;
  }
  const cands = searchFoods(foods, q, 60);
  if (!cands.length) return undefined;
  const words = q.split(" ");
  let best: Food | undefined;
  let bestScore = Infinity;
  cands.forEach((f, i) => {
    const name = f.name.toLowerCase();
    const head = name.split(",")[0];
    let score = i;
    if (words.every((w) => head.includes(w))) score -= 40;
    if (ODD.test(name) && !words.some((w) => ODD.test(w))) score += 60;
    if (/\braw\b|\bcooked\b|\bplain\b/.test(name)) score -= 10;
    if (/\b[A-Z]{3,}\b/.test(f.name)) score += 40;
    if (!isEverydayFood(f)) score += 100;
    score -= Object.keys(f.n).length / 2;
    if (score < bestScore) { bestScore = score; best = f; }
  });
  return best;
}
