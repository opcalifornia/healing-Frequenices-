import { ALL_RECIPES } from "./allRecipes";
import { RecipeImport } from "./RecipeImport";
import { useMyRecipes, useMyRecipeStore } from "../store/myRecipes";
import { scaleAmount, scaledServes, SERVING_FACTORS } from "./scale";
import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ALLERGEN_LABEL, RECIPES, TAG_LABEL, dishListItems, hasVitaminKFlag, type Recipe, type RecipeTag } from "./recipes";
import { Evidence, Sheet, SourceLink, useToast } from "./ui";
import { TiltCard } from "./motion";
import { ScheduleButton } from "./CalendarUI";
import { useKitchen, useNourish, useShoppingList } from "../store/nourish";
import { useSavedRecipes } from "../store/recipeBox";
import { flags, useAbout } from "../store/wellness";
import { forGoals } from "./mealPlan";
import { RecipeActions } from "./RecipeActions";
import { DishArt } from "./DishArt";
import { dishVars } from "./dishColor";
import { statusFor } from "./kitchen";

import { Icon } from "../components/Icon";

type Filter = "all" | "mine" | "saved" | "ready" | "own" | Extract<RecipeTag, "quick" | "fiber" | "protein" | "omega-3" | "gut">;
const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "all", label: "All" },
  { id: "quick", label: "Quick" },
  { id: "fiber", label: "High fiber" },
  { id: "protein", label: "Plant protein" },
  { id: "omega-3", label: "Omega-3" },
  { id: "gut", label: "Gut-friendly" },
];

/** Colors match the Build-a-plate tool. */
const PLATE_COLORS = { veg: "#7cb342", grain: "#f9a825", protein: "#a1887f" } as const;
const PLATE_LABEL = { veg: "Veg & fruit", grain: "Grains", protein: "Protein" } as const;

/** A tiny plate whose segments sweep in to show the recipe's rough split. */
export function RecipePlate({ r, size = 72 }: { r: Recipe; size?: number }) {
  const reduce = useReducedMotion();
  const maskId = `rplate-${useId().replace(/:/g, "")}`;
  const R = 15.9155; // circumference of 100
  let offset = 0;
  const segs = (Object.keys(PLATE_COLORS) as Array<keyof typeof PLATE_COLORS>)
    .map((k) => ({ k, share: r.plate[k] }))
    .filter((s) => s.share > 0)
    .map((s) => {
      const seg = { ...s, start: offset };
      offset += s.share * 100;
      return seg;
    });
  const label = segs.map((s) => `${PLATE_LABEL[s.k]} ${Math.round(s.share * 100)}%`).join(", ");
  return (
    <svg viewBox="0 0 42 42" width={size} height={size} className="rplate" role="img" aria-label={`Rough plate split: ${label}`}>
      <circle cx="21" cy="21" r="20" fill="rgba(243,234,216,0.07)" stroke="rgba(243,234,216,0.18)" strokeWidth="0.6" />
      <defs>
        <mask id={maskId}>
          <motion.circle
            cx="21"
            cy="21"
            r={R}
            fill="none"
            stroke="#fff"
            strokeWidth="8"
            transform="rotate(-90 21 21)"
            initial={reduce ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          />
        </mask>
      </defs>
      <g transform="rotate(-90 21 21)" mask={`url(#${maskId})`}>
        {segs.map((s) => (
          <circle
            key={s.k}
            cx="21"
            cy="21"
            r={R}
            fill="none"
            stroke={PLATE_COLORS[s.k]}
            strokeWidth="7"
            strokeDasharray={`${Math.max(0, s.share * 100 - 1.2)} ${100 - s.share * 100 + 1.2}`}
            strokeDashoffset={-s.start}
          />
        ))}
      </g>
      <circle cx="21" cy="21" r="9" fill="#141813" />
    </svg>
  );
}

function PlateLegend({ r }: { r: Recipe }) {
  return (
    <ul className="rplate__legend">
      {(Object.keys(PLATE_COLORS) as Array<keyof typeof PLATE_COLORS>).filter((k) => r.plate[k] > 0).map((k) => (
        <li key={k}><i style={{ background: PLATE_COLORS[k] }} />{PLATE_LABEL[k]}<b>~{Math.round(r.plate[k] * 100)}%</b></li>
      ))}
    </ul>
  );
}

export function Recipes() {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<Recipe | null>(null);
  const goals = useAbout().goals;
  const have = useKitchen();
  const goalIds = useMemo(() => new Set(forGoals(RECIPES, goals).map((r) => r.id)), [goals]);
  const hasGoalFilter = goalIds.size > 0 && goalIds.size < RECIPES.length;
  const savedIds = useSavedRecipes();
  const own = useMyRecipes();
  const [adding, setAdding] = useState(false);
  const readyList = useMemo(() => [...own, ...ALL_RECIPES].map((r) => statusFor(r, have)).filter((x) => x.missing.length <= 2).sort((a, b) => a.missing.length - b.missing.length).map((x) => x.recipe), [have, own]);
  const shown = useMemo(() => (filter === "ready" ? readyList : filter === "own" ? own : filter === "all" ? [...own, ...RECIPES] : filter === "saved" ? [...own, ...RECIPES].filter((r) => savedIds.includes(r.id)) : filter === "mine" ? RECIPES.filter((r) => goalIds.has(r.id)) : RECIPES.filter((r) => r.tags.includes(filter))), [filter, goalIds, savedIds, readyList, own]);

  return (
    <>
      <p className="recipes__add"><button className="btn btn--secondary btn--small" onClick={() => setAdding(true)}><Icon name="plus" size={18} /> Add your own recipe</button></p>
      <div className="recipes__chips" role="group" aria-label="Filter recipes">
        {own.length > 0 && <button className={`chip ${filter === "own" ? "is-on" : ""}`} aria-pressed={filter === "own"} onClick={() => setFilter("own")}>My recipes ({own.length})</button>}
        {savedIds.length > 0 && <button className={`chip ${filter === "saved" ? "is-on" : ""}`} aria-pressed={filter === "saved"} onClick={() => setFilter("saved")}>♥ Saved</button>}
        {have.length > 0 && <button className={`chip ${filter === "ready" ? "is-on" : ""}`} aria-pressed={filter === "ready"} onClick={() => setFilter("ready")}>Cook now ({readyList.length})</button>}
        {hasGoalFilter && <button className={`chip ${filter === "mine" ? "is-on" : ""}`} aria-pressed={filter === "mine"} onClick={() => setFilter("mine")}>For my goals</button>}
        {FILTERS.map((f) => (
          <button key={f.id} className={`chip ${filter === f.id ? "is-on" : ""}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <motion.ul className="recipes__grid" layout>
        <AnimatePresence initial={false}>
          {shown.map((r) => (
            <motion.li key={r.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.25 }}>
              <TiltCard className="rcard" max={5} onClick={() => setOpen(r)} label={`${r.title}: open recipe`} style={{ "--h": r.hue, ...dishVars(r.id) } as React.CSSProperties}>
                <div className="rcard__top">
                  <DishArt id={r.id} className="rcard__art" />
                  <span className="rcard__time"><Icon name="timer" size={14} /> {r.minutes} min</span>
                </div>
                <strong>{r.title}</strong>
                <span className="rcard__blurb">{r.blurb}</span>
                {have.length > 0 && (() => { const st = statusFor(r, have); return <span className="rcard__have">{st.missing.length === 0 ? "You have everything" : `You have ${st.have} of ${st.total}`}</span>; })()}
                <span className="rcard__tags">
                  {r.tags.filter((t) => t !== "vegetarian" || !r.tags.includes("vegan")).slice(0, 3).map((t) => <em key={t}>{TAG_LABEL[t]}</em>)}
                </span>
              </TiltCard>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      <Sheet open={!!open} onClose={() => setOpen(null)} label={open?.title ?? "Recipe"}>
        {open && <RecipeDetail r={open} onRemoved={() => setOpen(null)} />}
      </Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} label="Add your own recipe">
        {adding && <RecipeImport onSaved={(r) => { setAdding(false); setFilter("own"); setOpen(r); }} />}
      </Sheet>
    </>
  );
}

export function RecipeDetail({ r, onRemoved }: { r: Recipe; onRemoved?: () => void }) {
  const removeOwn = useMyRecipeStore((x) => x.remove);
  const list = useShoppingList();
  const addItems = useNourish((s) => s.addItems);
  const removeDish = useNourish((s) => s.removeDish);
  const atHome = useKitchen();
  const toast = useToast();
  const about = useAbout();
  const f = flags(about.considerations);
  const onThinners = about.considerations.includes("thinners");
  const [have, setHave] = useState<Set<number>>(new Set());
  const [factor, setFactor] = useState(1);
  const onList = useMemo(() => new Set(list.map((i) => i.id)), [list]);
  const pending = dishListItems(r, onList, atHome, factor);
  const onListForDish = list.some((i) => i.dish?.id === r.id);

  const addAll = () => {
    const items = dishListItems(r, onList, atHome, factor);
    addItems(items);
    const owned = items.filter((i) => i.checked).length;
    toast.show(items.length ? `Added ${items.length} item${items.length === 1 ? "" : "s"} under "${r.title}"${owned ? `. ${owned} you already have are ticked` : ""}` : "Already on your list");
  };
  const toggleHave = (i: number) =>
    setHave((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <article className="rdetail" style={{ "--h": r.hue, ...dishVars(r.id) } as React.CSSProperties}>
      <div className="rdetail__top">
        <DishArt id={r.id} className="rdetail__art" />
        <div className="rdetail__head">
          <span className="rooted__eyebrow">Recipe · serves {scaledServes(r.serves, factor)}</span>
          <h2>{r.title}</h2>
          <span className="rdetail__meta"><Icon name="timer" size={15} /> {r.minutes} min{r.wait ? `, ${r.wait}` : ""}</span>
          <PlateLegend r={r} />
        </div>
      </div>

      <div className="rdetail__body">
        <div className="rdetail__actions">
          <button className="btn btn--primary btn--small" onClick={addAll} disabled={pending.length === 0}>
            <Icon name={pending.length ? "plus" : "check"} size={18} /> {pending.length ? "Add all ingredients to my list" : "On your list under this recipe"}
          </button>
          {onListForDish && <button className="btn btn--secondary btn--small" onClick={() => { removeDish(r.id); toast.show("Removed from your list"); }}>Remove from list</button>}
          <ScheduleButton
            draft={{ title: `Cook: ${r.title}`, kind: "nourish", minutes: r.minutes, repeat: "none", to: "/nourish#recipes", time: "18:00" }}
            label="Plan to cook it"
          />
        </div>

        <RecipeActions r={r} factor={factor} />

        {about.considerations.includes("eating") && (
          <p className="for-you"><span><strong>Based on your profile:</strong> amounts here are just for shopping. Eat what feels right for you, and a dietitian can help if meals feel stressful.</span></p>
        )}
        {onThinners && hasVitaminKFlag(r) && (
          <p className="for-you"><span><strong>Based on your profile:</strong> this recipe has leafy greens. With warfarin, steady amounts week to week matter more than avoiding them.</span></p>
        )}
        {f.careHerbs && r.ingredients.some((i) => i.pantryId === "burdock-root") && (
          <p className="for-you"><span><strong>Based on your profile:</strong> burdock as a vegetable side is usually fine, but check with your clinician if you take diabetes or blood-pressure medicine.</span></p>
        )}

        {r.custom && (
          <p className="rdetail__own">
            This is your own recipe{r.sourceUrl ? <>, from <a href={r.sourceUrl} target="_blank" rel="noreferrer">{(() => { try { return new URL(r.sourceUrl).hostname.replace(/^www\./, ""); } catch { return "its source"; } })()}</a></> : ""}. Rooted hasn't reviewed it, so it has no evidence rating and isn't checked for allergens.
            <button onClick={() => { if (confirm(`Delete "${r.title}" from your recipes?`)) { removeOwn(r.id); onRemoved?.(); } }}>Delete this recipe</button>
          </p>
        )}
        <section>
          {r.note && <p className="rdetail__note"><strong>About this version:</strong> {r.note}</p>}
          <h3>Ingredients</h3>
          <div className="rdetail__scale" role="group" aria-label="Scale the recipe">
            <span>Makes {r.serves}. Cook for:</span>
            {SERVING_FACTORS.filter((f, n, arr) => arr.findIndex((g) => scaledServes(r.serves, g) === scaledServes(r.serves, f)) === n).map((f) => <button key={f} className={`chip ${factor === f ? "is-on" : ""}`} aria-pressed={factor === f} onClick={() => setFactor(f)}>{scaledServes(r.serves, f)}</button>)}
          </div>
          <p className="rdetail__hint">Adding puts every ingredient on your list under this recipe's name, so you know what each item is for.</p>
          <ul className="rdetail__ing">
            {r.ingredients.map((ing, i) => (
              <li key={i}>
                <button className={`rdetail__check ${have.has(i) ? "is-done" : ""}`} onClick={() => toggleHave(i)} aria-pressed={have.has(i)} aria-label={`${ing.name}: ${have.has(i) ? "have it" : "mark as have it"}`}>
                  <span className="slist__check">{have.has(i) && <Icon name="check" size={16} />}</span>
                  <span className="rdetail__name">{ing.name}</span>
                  <span className="rdetail__amt">{scaleAmount(ing.amount, factor)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="rdetail__hint">Tick what you already have. The list button adds anything not already on your shopping list.</p>
        </section>

        <section>
          <h3>Steps</h3>
          <ol className="rdetail__steps">{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>

{!r.custom && (
                <section className="rdetail__why">
          <h3>Why it's good <Evidence s={r.why.evidence} /></h3>
          <p>{r.why.text}</p>
          <ul className="pdetail__sources">{r.why.sources.map((s) => <li key={s.text}><SourceLink s={s} /></li>)}</ul>
        </section>
        )}

        {(r.allergens.length > 0 || r.cautions.length > 0) && (
          <section className="pdetail__caution">
            <h3><Icon name="info" size={18} /> Good to know</h3>
            {r.allergens.length > 0 && (
              <p className="rdetail__allergens">Contains: {r.allergens.map((a) => <em key={a}>{ALLERGEN_LABEL[a]}</em>)}</p>
            )}
            <ul className="pdetail__list">{r.cautions.map((c) => <li key={c}>{c}</li>)}</ul>
          </section>
        )}
        {r.swaps && (
          <section>
            <h3>Swaps</h3>
            <ul className="pdetail__list">{r.swaps.map((s) => <li key={s}>{s}</li>)}</ul>
          </section>
        )}
        <p className="pdetail__fine">General information, not medical or dietary advice.</p>
      </div>
      {toast.node}
    </article>
  );
}
