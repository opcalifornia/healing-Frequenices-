import type { Ingredient, Recipe } from "./recipes";

/**
 * Turns a recipe someone pastes (or a recipe web page) into a Rooted recipe, so their own dishes can be scaled,
 * planned, shopped for and cooked step by step like the built-in ones. Rooted doesn't review these: no evidence
 * rating and no allergen check is claimed for them.
 */
export interface RecipeDraft {
  title: string;
  serves: number;
  minutes: number;
  ingredients: Ingredient[];
  steps: string[];
  sourceUrl?: string;
}

const UNIT = "(?:cups?|c\\.?|tablespoons?|tbsps?\\.?|tbs\\.?|teaspoons?|tsps?\\.?|grams?|g|kilograms?|kg|ounces?|oz\\.?|pounds?|lbs?\\.?|ml|millilit(?:er|re)s?|l|lit(?:er|re)s?|pinch(?:es)?|dash(?:es)?|cloves?|cans?|tins?|slices?|sticks?|bunch(?:es)?|handfuls?|sprigs?|stalks?|heads?|packages?|pkgs?\\.?|jars?|pieces?|large|medium|small)";
const NUM = "(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞]|\\d+\\s*[¼½¾⅓⅔⅛⅜⅝⅞]|an?\\b)";
const AMOUNT = new RegExp(`^(${NUM}(?:\\s*(?:-|–|to)\\s*${NUM})?(?:\\s*${UNIT}\\b)?(?:\\s*\\([^)]*\\))?)\\s+(?:of\\s+)?(.+)$`, "i");

/** "2 cups brown rice, rinsed" -> { amount: "2 cups", name: "Brown rice, rinsed" } */
export function splitAmount(line: string): Ingredient {
  const text = line.replace(/^\s*(?:[-•*▢☐□]|\d+[.)])\s+/, "").replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();
  const m = AMOUNT.exec(text);
  const name = (m ? m[2] : text).trim();
  return { amount: m ? m[1].trim() : "", name: name.charAt(0).toUpperCase() + name.slice(1) };
}

const clean = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&frac12;/g, "½").replace(/&frac14;/g, "¼").replace(/&frac34;/g, "¾").replace(/&deg;/g, "°").replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();

/** Minutes from an ISO 8601 duration ("PT1H30M") or loose text ("1 hr 30 min", "45 minutes"). */
export function minutesOf(s: unknown): number {
  if (typeof s !== "string") return 0;
  const iso = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i.exec(s.trim());
  if (iso && (iso[1] || iso[2] || iso[3])) return (+(iso[1] ?? 0)) * 1440 + (+(iso[2] ?? 0)) * 60 + +(iso[3] ?? 0);
  const h = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i.exec(s);
  const m = /(\d+)\s*(?:minutes?|mins?|m)\b/i.exec(s);
  return Math.round((h ? +h[1] * 60 : 0) + (m ? +m[1] : 0));
}
const servesOf = (s: unknown): number => {
  const m = /\d+/.exec(Array.isArray(s) ? String(s[0]) : String(s ?? ""));
  return m ? Math.min(50, Math.max(1, +m[0])) : 0;
};

/** A recipe written as plain text: a title, then ingredients and steps, with or without headings. */
export function parseRecipeText(input: string): RecipeDraft {
  const lines = input.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  const draft: RecipeDraft = { title: "", serves: 0, minutes: 0, ingredients: [], steps: [] };
  let mode: "" | "ing" | "steps" = "";
  const hasHeads = lines.some((l) => /^(ingredients?|what you(?:'ll)? need)\b/i.test(l)) && lines.some((l) => /^(instructions?|method|directions?|steps?|preparation|how to make)\b/i.test(l));
  for (const raw of lines) {
    const l = raw.replace(/^#+\s*/, "").replace(/\*\*/g, "");
    if (/^(ingredients?|what you(?:'ll)? need)\b\s*:?$/i.test(l)) { mode = "ing"; continue; }
    if (/^(instructions?|method|directions?|steps?|preparation|how to make(?: it)?)\b\s*:?$/i.test(l)) { mode = "steps"; continue; }
    if (/^(notes?|nutrition|tips?)\b\s*:?$/i.test(l)) { mode = ""; continue; }
    const sv = /^(?:serves|servings?|yield|makes)\s*:?\s*(\d+)/i.exec(l) ?? /(\d+)\s+servings?\b/i.exec(l);
    if (sv && l.length < 40) { draft.serves ||= servesOf(sv[1]); continue; }
    if (/^(?:total|cook|prep|ready in)[\w ]*:?\s*\d/i.test(l) && l.length < 50) { draft.minutes += /total|ready/i.test(l) ? 0 : minutesOf(l); if (/total|ready/i.test(l)) draft.minutes = minutesOf(l) || draft.minutes; continue; }
    if (/^https?:\/\/\S+$/.test(l)) { draft.sourceUrl ||= l; continue; }
    if (!draft.title && !mode) { draft.title = l.replace(/\s*recipe$/i, "").slice(0, 80); continue; }
    if (mode === "ing") { draft.ingredients.push(splitAmount(l)); continue; }
    if (mode === "steps") { draft.steps.push(l.replace(/^\s*(?:step\s*)?\d+\s*[.):-]\s*/i, "")); continue; }
    if (hasHeads) continue;
    // No headings: a line that starts with an amount is an ingredient; a sentence is a step.
    if (AMOUNT.test(l.replace(/^\s*[-•*]\s+/, "")) && l.length < 90) draft.ingredients.push(splitAmount(l));
    else if (l.length > 25 || /^\s*(?:step\s*)?\d+\s*[.):]/i.test(l)) draft.steps.push(l.replace(/^\s*(?:step\s*)?\d+\s*[.):-]\s*/i, ""));
    else if (/^[-•*]\s+/.test(l)) draft.ingredients.push(splitAmount(l));
  }
  return draft;
}

type Json = Record<string, unknown>;
function findRecipeNode(node: unknown): Json | null {
  if (Array.isArray(node)) { for (const n of node) { const r = findRecipeNode(n); if (r) return r; } return null; }
  if (!node || typeof node !== "object") return null;
  const o = node as Json;
  const t = o["@type"];
  if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) return o;
  return findRecipeNode(o["@graph"]);
}
function stepsOf(v: unknown): string[] {
  if (typeof v === "string") return clean(v).split(/(?<=[.!?])\s+(?=[A-Z])|\n+/).map((s) => s.trim()).filter((s) => s.length > 3);
  if (Array.isArray(v)) return v.flatMap(stepsOf);
  if (v && typeof v === "object") {
    const o = v as Json;
    if (o.itemListElement) return stepsOf(o.itemListElement);
    if (typeof o.text === "string") return [clean(o.text)];
    if (typeof o.name === "string") return [clean(o.name)];
  }
  return [];
}

/** A recipe web page: most recipe sites describe the recipe in a standard block (schema.org) inside the page. */
export function parseRecipeHtml(html: string, url?: string): RecipeDraft | null {
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try { data = JSON.parse(m[1].trim()); } catch { continue; }
    const r = findRecipeNode(data);
    if (!r) continue;
    const ing = Array.isArray(r.recipeIngredient) ? r.recipeIngredient : Array.isArray(r.ingredients) ? r.ingredients : [];
    const draft: RecipeDraft = {
      title: clean(String(r.name ?? "")).slice(0, 80),
      serves: servesOf(r.recipeYield),
      minutes: minutesOf(r.totalTime) || minutesOf(r.cookTime) + minutesOf(r.prepTime),
      ingredients: ing.filter((x): x is string => typeof x === "string").map((x) => splitAmount(clean(x))),
      steps: stepsOf(r.recipeInstructions),
      sourceUrl: url,
    };
    if (draft.title && draft.ingredients.length) return draft;
  }
  return null;
}

/** What still needs fixing before a draft can be saved, in plain words. Empty when it's ready. */
export function draftProblems(d: RecipeDraft): string[] {
  const out: string[] = [];
  if (!d.title.trim()) out.push("Give it a name.");
  if (d.ingredients.filter((i) => i.name.trim()).length < 1) out.push("Add at least one ingredient.");
  if (d.steps.filter((s) => s.trim()).length < 1) out.push("Add at least one step.");
  return out;
}

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** A full recipe from a draft. Nothing about health is claimed for it. */
export function draftToRecipe(d: RecipeDraft, id = `my-${Date.now().toString(36)}-${(hash(d.title) % 1296).toString(36)}`): Recipe {
  const host = d.sourceUrl ? (() => { try { return new URL(d.sourceUrl!).hostname.replace(/^www\./, ""); } catch { return ""; } })() : "";
  return {
    id,
    title: d.title.trim(),
    blurb: host ? `Your recipe, from ${host}` : "Your own recipe",
    minutes: Math.min(600, Math.max(1, Math.round(d.minutes) || 30)),
    serves: Math.min(50, Math.max(1, Math.round(d.serves) || 2)),
    hue: hash(d.title) % 360,
    tags: [],
    goals: [],
    plate: { veg: 0, grain: 0, protein: 0 },
    ingredients: d.ingredients.filter((i) => i.name.trim()).map((i) => ({ name: i.name.trim(), amount: i.amount.trim(), aisle: "Other" })),
    steps: d.steps.map((s) => s.trim()).filter(Boolean),
    why: { text: "", evidence: "None", sources: [] },
    allergens: [],
    cautions: [],
    custom: true,
    sourceUrl: d.sourceUrl,
  };
}

/** Try to read a recipe straight from a link. Most sites block this from a browser; the caller falls back to paste. */
export async function fetchRecipe(url: string, fetchImpl: typeof fetch = fetch): Promise<RecipeDraft> {
  if (!/^https:\/\/[^\s/]+\.[^\s/]+/i.test(url)) throw new Error("That doesn't look like a web link. It should start with https://");
  let html: string;
  try {
    const res = await fetchImpl(url, { headers: { Accept: "text/html" } });
    if (!res.ok) throw new Error(String(res.status));
    html = await res.text();
  } catch {
    throw new Error("That site doesn't let apps read its pages directly. Open the page, copy the recipe, and paste it below.");
  }
  const d = parseRecipeHtml(html, url);
  if (!d) throw new Error("No recipe was found on that page. Copy the recipe and paste it below.");
  return d;
}
