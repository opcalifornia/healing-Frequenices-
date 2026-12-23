import { useState } from "react";
import { Icon } from "../components/Icon";
import { Evidence, SourceLink, useToast } from "./ui";
import { loadFoods } from "./foodDb";
import {
  AGE_BANDS, BLOOD_CLAIMS, matchFood, BLOOD_FINDING, BLOOD_REAL, CUSACK, DV_NOTE, MEAL_GOALS, WANG, ageCheck, checkIngredient, goalResults, mealTotals, parseAmount, splitIngredients, type MealTotals,
  type AgeBand, type BloodType, type IngredientCheck, type MealGoal,
} from "./mealCheck";
import { useMealCheck, useMealProfile, useSavedMeals } from "../store/mealCheck";
import { useAbout } from "../store/wellness";
import "./MealCheck.css";

const BLOOD: BloodType[] = ["O", "A", "B", "AB"];

/**
 * Type a meal you enjoy and its ingredients. See what each ingredient brings (from USDA data), how the meal relates
 * to your goals and age (with evidence ratings), and what research says about blood type and food.
 */
export function MealCheck() {
  const profile = useMealProfile();
  const setProfile = useMealCheck((s) => s.setProfile);
  const saveMeal = useMealCheck((s) => s.saveMeal);
  const removeMeal = useMealCheck((s) => s.removeMeal);
  const saved = useSavedMeals();
  const gentle = useAbout().considerations.includes("eating");
  const toast = useToast();
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<IngredientCheck[] | null>(null);
  const [noDb, setNoDb] = useState(false);
  const [totals, setTotals] = useState<MealTotals | null>(null);

  const toggleGoal = (g: MealGoal) => setProfile({ goals: profile.goals.includes(g) ? profile.goals.filter((x) => x !== g) : [...profile.goals, g] });
  const run = async (src = text) => {
    const list = splitIngredients(src);
    if (!list.length) return;
    setBusy(true);
    const db = await loadFoods();
    setNoDb(!db);
    const amounts = list.map(parseAmount);
    const matched = amounts.map((a) => (db ? matchFood(db.foods, a.food) : undefined));
    const checked = list.map((t, i) => checkIngredient(t, matched[i], amounts[i].grams, amounts[i].approx));
    setItems(checked);
    setTotals(mealTotals(checked, matched));
    setBusy(false);
    setTimeout(() => document.getElementById("mc-results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const results = items ? goalResults(items, profile.goals) : [];
  const age = items && profile.age ? ageCheck(profile.age, items) : null;

  return (
    <div className="mc">
      <div className="r-card mc__card">
        <h3>1. About you</h3>
        <p className="mc__hint">Everything here stays on this device. All of it is optional.</p>
        <span className="mc__label">What are you working toward? Pick any.</span>
        <div className="mc__chips" role="group" aria-label="Goals">
          {MEAL_GOALS.map((g) => <button key={g.id} className={`chip ${profile.goals.includes(g.id) ? "is-on" : ""}`} aria-pressed={profile.goals.includes(g.id)} onClick={() => toggleGoal(g.id)}>{g.label}</button>)}
        </div>
        <span className="mc__label">Age</span>
        <div className="mc__chips" role="group" aria-label="Age">
          {AGE_BANDS.map((a) => <button key={a} className={`chip ${profile.age === a ? "is-on" : ""}`} aria-pressed={profile.age === a} onClick={() => setProfile({ age: profile.age === a ? null : (a as AgeBand) })}>{a}</button>)}
        </div>
        <span className="mc__label">Blood type (if you know it)</span>
        <div className="mc__chips" role="group" aria-label="Blood type">
          {BLOOD.map((b) => <button key={b} className={`chip ${profile.blood === b ? "is-on" : ""}`} aria-pressed={profile.blood === b} onClick={() => setProfile({ blood: profile.blood === b ? null : b })}>{b}</button>)}
        </div>
      </div>

      <div className="r-card mc__card">
        <h3>2. A meal you enjoy</h3>
        <label className="mc__label" htmlFor="mc-name">Name of the meal</label>
        <input id="mc-name" className="mc__input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Chicken burrito bowl" autoComplete="off" />
        <label className="mc__label" htmlFor="mc-ing">Every ingredient you know is in it, one per line. Add amounts if you know them, like "150 g chicken breast" or "2 eggs"</label>
        <textarea id="mc-ing" className="mc__input" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={"chicken breast\nbrown rice\nblack beans\navocado\nsalsa\ncheddar cheese"} />
        <div className="mc__actions">
          <button className="btn btn--primary" disabled={busy || splitIngredients(text).length === 0} onClick={() => void run()}>{busy ? "Checking…" : "Check this meal"}</button>
          {items && name.trim() && <button className="btn btn--secondary" onClick={() => { saveMeal(name, text); toast.show("Meal saved on this device"); }}><Icon name="bookmark" size={18} /> Save meal</button>}
        </div>
        {saved.length > 0 && (
          <div className="mc__saved">
            <span className="mc__label">Your saved meals</span>
            <ul>
              {saved.map((m) => (
                <li key={m.id}>
                  <button className="chip" onClick={() => { setName(m.name); setText(m.ingredients); void run(m.ingredients); }}>{m.name}</button>
                  <button className="icon-btn icon-btn--small" aria-label={`Delete ${m.name}`} onClick={() => removeMeal(m.id)}><Icon name="trash" size={16} /></button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {items && (
        <div id="mc-results" className="mc__results">
          {gentle && <p className="for-you"><span><strong>Based on your profile:</strong> this is information about foods, not a judgement on your meal. Nothing here is a rule. A dietitian can help if eating feels stressful.</span></p>}

          <section className="r-card mc__card" aria-label="What each ingredient brings">
            <h3>What's in {name.trim() || "this meal"}</h3>
            {noDb && <p className="mc__hint">The food database couldn't load, so nutrient details are missing. Goal notes below still work from the ingredient names.</p>}
            <ul className="mc__ings">
              {items.map((i) => (
                <li key={i.text}>
                  <strong>{i.text}</strong>
                  {i.match ? <small>Matched to: {i.match}</small> : <small>Not found in the food database, so no nutrient details.</small>}
                  {i.brings.length > 0 ? (
                    <div className="mc__brings">{i.brings.map((b) => <span key={b.key}>{b.label} <b>{b.pct > 300 ? "300+" : b.pct}%</b></span>)}</div>
                  ) : i.match && !i.forAmount?.length ? <small>Not a rich source of any single vitamin or mineral per 100 g. It can still add flavour, fluid or variety.</small> : null}
                  {i.grams && i.forAmount && i.forAmount.length > 0 && (
                    <>
                      <span className="mc__amount">In your {i.approx ? "about " : ""}{i.grams} g:</span>
                      <div className="mc__brings">{i.forAmount.map((b) => <span key={b.key}>{b.label} <b>{b.pct > 300 ? "300+" : b.pct}%</b></span>)}</div>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <p className="mc__fine">{DV_NOTE} Source: USDA FoodData Central.</p>
          </section>

          {totals && totals.counted > 0 && (
            <section className="r-card mc__card" aria-label="The whole meal">
              <h3>The whole meal, for the amounts you gave</h3>
              <div className="mc__totals">
                <div><strong>{totals.protein} g</strong><span>protein</span></div>
                <div><strong>{totals.fiber} g</strong><span>fibre</span></div>
              </div>
              {totals.rich.length > 0 && (
                <>
                  <span className="mc__label">A fifth or more of a day's worth of:</span>
                  <div className="mc__brings">{totals.rich.map((b) => <span key={b.key}>{b.label} <b>{b.pct > 300 ? "300+" : b.pct}%</b></span>)}</div>
                </>
              )}
              <p className="mc__fine">
                Counts {totals.counted} of {totals.of} ingredients{totals.counted < totals.of ? ": the others have no weight, so the real totals are higher. Give amounts in grams or ounces to include them (cups vary too much by food)" : ""}. Counted foods like eggs use a typical size. Database values are mostly for raw foods, and cooking changes some of them.
              </p>
            </section>
          )}

          {profile.goals.length === 0 ? (
            <p className="r-card mc__card mc__hint">Pick a goal above to see how this meal relates to it.</p>
          ) : results.map((r) => {
            const g = MEAL_GOALS.find((x) => x.id === r.goal)!;
            return (
              <section key={r.goal} className="r-card mc__card" aria-label={g.label}>
                <h3>For your goal: {g.label}</h3>
                <p className="mc__hint">{g.honest}</p>
                {r.nothing && <p>Nothing in this meal stands out for this goal, either way. That's common and fine.</p>}
                {r.helps.length > 0 && (
                  <div className="mc__group mc__group--helps">
                    <h4>May help</h4>
                    <ul>{r.helps.map((n) => <li key={n.trait}><p><b>{n.ingredients.join(", ")}.</b> {n.text} <Evidence s={n.evidence} short /></p><SourceLink s={n.source} /></li>)}</ul>
                  </div>
                )}
                {r.watch.length > 0 && (
                  <div className="mc__group mc__group--watch">
                    <h4>Worth knowing</h4>
                    <ul>{r.watch.map((n) => <li key={n.trait}><p><b>{n.ingredients.join(", ")}.</b> {n.text} <Evidence s={n.evidence} short /></p><SourceLink s={n.source} /></li>)}</ul>
                  </div>
                )}
              </section>
            );
          })}

          {age && profile.age && (
            <section className="r-card mc__card" aria-label="For your age">
              <h3>For your age ({profile.age})</h3>
              <p>{age.text}</p>
              {age.has.length > 0 && <ul className="mc__age">{age.has.map((h) => <li key={h.label}><Icon name="check" size={16} /> <b>{h.label}</b> from {h.from.join(", ")}</li>)}</ul>}
              {age.missing.length > 0 && <p className="mc__hint">This meal isn't a rich source of: {age.missing.join(", ")}. Other meals in your day can cover those.</p>}
              <SourceLink s={age.source} />
            </section>
          )}

          <section className="r-card mc__card mc__blood" aria-label="Blood type">
            <h3>About blood type{profile.blood ? ` ${profile.blood}` : ""} and food <Evidence s="None" short /></h3>
            {profile.blood && <p><b>The claim.</b> {BLOOD_CLAIMS[profile.blood]}</p>}
            <p><b>What research found.</b> {BLOOD_FINDING}</p>
            <p className="mc__hint">{BLOOD_REAL}</p>
            <ul className="mc__src"><li><SourceLink s={CUSACK} /></li><li><SourceLink s={WANG} /></li></ul>
          </section>

          <p className="mc__fine">General information, not medical or dietary advice. It doesn't know your allergies, medicines or health conditions. If you have any, or you're pregnant, check with a clinician or dietitian.</p>
        </div>
      )}
      {toast.node}
    </div>
  );
}
