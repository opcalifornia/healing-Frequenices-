import { FEATURES } from "./features";
import { TECHNIQUES } from "./breathContent";
import { ROUTINES } from "./moveContent";
import { COMBOS } from "./comboContent";
import { PROGRAMS } from "./programs";
import { PANTRY } from "./pantryContent";
import { NUTRIENTS } from "./nutrientsContent";
import { ADDITIVES } from "./additivesContent";
import { ALL_RECIPES } from "./allRecipes";
import { cuisineById, type WorldRecipe } from "./worldRecipes";
import { LEARN_DATA } from "./breatheLessons";
import { MIND_DATA } from "./mindLessons";
import { NOURISH_LESSONS } from "./lessons/nourish";
import { LIGHT_LESSONS } from "./lessons/light";
import { MOVE_LESSONS } from "./lessons/move";
import { SPIRIT_LESSONS } from "./lessons/spirit";
import { RITUALS } from "./rituals";

/** Everything in the app outside the frequency catalog, searchable from one box. */
export type HitKind = "Tool" | "Breathing" | "Lesson" | "Recipe" | "Food" | "Nutrient" | "Additive" | "Movement" | "Combo" | "Program" | "Ritual";

export interface Hit {
  id: string;
  kind: HitKind;
  title: string;
  sub: string;
  to: string;
  /** Lower-cased text the query is matched against. */
  hay: string;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const hit = (kind: HitKind, id: string, title: string, sub: string, to: string, extra = ""): Hit => ({ id: `${kind}:${id}`, kind, title, sub, to, hay: norm(`${title} ${sub} ${extra} ${kind}`) });

let INDEX: Hit[] | null = null;

export function searchIndex(): Hit[] {
  if (INDEX) return INDEX;
  const out: Hit[] = [];
  for (const f of FEATURES) out.push(hit("Tool", f.id, f.title, f.what, f.to, `${f.area} ${f.why}`));
  for (const t of TECHNIQUES) out.push(hit("Breathing", t.id, t.name, `${t.short}. ${t.when}`, `/breathe?open=${t.id}`, t.why));
  for (const l of LEARN_DATA.lessons) out.push(hit("Lesson", l.id, l.title, l.tagline, `/breathe?lesson=${l.id}#learnmore`, "breathing lungs brain"));
  for (const l of MIND_DATA.lessons) out.push(hit("Lesson", l.id, l.title, l.tagline, `/learn/mind?lesson=${l.id}#lessons`, "mind brain trauma reward dopamine self-talk"));
  for (const [lessons, base, extra] of [
    [NOURISH_LESSONS, "/nourish", "food nutrition digestion"], [LIGHT_LESSONS, "/light", "sleep light body clock"],
    [MOVE_LESSONS, "/move", "movement exercise muscles"], [SPIRIT_LESSONS, "/spirit", "meditation gratitude journal"],
  ] as const) for (const l of lessons) out.push(hit("Lesson", l.id, l.title, l.tagline, `${base}?lesson=${l.id}#lessons`, extra));
  for (const r of ALL_RECIPES) {
    const cu = (r as Partial<WorldRecipe>).cuisine ? cuisineById((r as WorldRecipe).cuisine) : undefined;
    out.push(hit("Recipe", r.id, r.title, `${cu ? `${cu.name} · ` : ""}${r.minutes} min · ${r.blurb}`, `/nourish?recipe=${r.id}`, `${r.tags.join(" ")} ${r.ingredients.map((i) => i.name).join(" ")} ${cu?.region ?? ""}`));
  }
  for (const p of PANTRY) out.push(hit("Food", p.id, p.name, p.summary, "/nourish#pantry", p.benefits.join(" ")));
  for (const n of NUTRIENTS) out.push(hit("Nutrient", n.id, n.name, n.summary, `/nutrients?open=${n.id}`, n.plants.join(" ")));
  for (const a of ADDITIVES) out.push(hit("Additive", a.id, `${a.code} ${a.name}`.trim(), a.summary, "/scan#guide", a.kind));
  for (const r of ROUTINES) out.push(hit("Movement", r.id, r.name, `${r.minutes} min · ${r.when}`, `/move?open=${r.id}`, r.kind));
  for (const c of COMBOS) out.push(hit("Combo", c.id, c.name, c.tagline, `/combos?open=${c.id}`, c.why));
  for (const p of PROGRAMS.filter((x) => x.live)) out.push(hit("Program", p.id, p.title, `${p.tagline} · ${p.days.length} days`, `/program/${p.id}`, p.about));
  for (const r of RITUALS) out.push(hit("Ritual", r.id, `${r.name} ritual`, `${r.window}. ${r.tagline}`, `/rituals/${r.id}`, r.recipe.ingredients.map((i) => i.name).join(" ")));
  INDEX = out;
  return out;
}

/** Order kinds appear in the results. */
export const KIND_ORDER: HitKind[] = ["Tool", "Breathing", "Ritual", "Program", "Combo", "Movement", "Lesson", "Recipe", "Food", "Nutrient", "Additive"];

/** Every word must match. Title matches rank above description matches. */
export function searchEverything(query: string, limitPerKind = 6): Array<{ kind: HitKind; hits: Hit[]; total: number }> {
  const words = norm(query).split(/\s+/).filter((w) => w.length > 1 || /\d/.test(w));
  if (!words.length) return [];
  const scored = searchIndex()
    .filter((h) => words.every((w) => h.hay.includes(w)))
    .map((h) => ({ h, s: words.reduce((a, w) => a + (norm(h.title).startsWith(w) ? 3 : norm(h.title).includes(w) ? 2 : 0), 0) }))
    .sort((a, b) => b.s - a.s || a.h.title.length - b.h.title.length);
  return KIND_ORDER.map((kind) => {
    const all = scored.filter((x) => x.h.kind === kind).map((x) => x.h);
    return { kind, hits: all.slice(0, limitPerKind), total: all.length };
  }).filter((g) => g.total > 0);
}
