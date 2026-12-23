import { useState } from "react";
import { Icon } from "../components/Icon";
import { draftProblems, draftToRecipe, fetchRecipe, parseRecipeText, splitAmount, type RecipeDraft } from "./recipeImport";
import { useMyRecipeStore } from "../store/myRecipes";
import type { Recipe } from "./recipes";
import "./RecipeImport.css";

const toLines = (d: RecipeDraft) => d.ingredients.map((i) => (i.amount ? `${i.amount} ${i.name.charAt(0).toLowerCase()}${i.name.slice(1)}` : i.name)).join("\n");

/** Add your own recipe: paste it (or try a link), check what was read, fix anything, and save it to this device. */
export function RecipeImport({ onSaved }: { onSaved(r: Recipe): void }) {
  const save = useMyRecipeStore((s) => s.save);
  const [url, setUrl] = useState("");
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const [ing, setIng] = useState("");
  const [steps, setSteps] = useState("");

  const open = (d: RecipeDraft) => { setDraft(d); setIng(toLines(d)); setSteps(d.steps.join("\n")); setError(""); };
  const readLink = async () => {
    setBusy(true); setError("");
    try { open(await fetchRecipe(url.trim())); } catch (e) { setError(e instanceof Error ? e.message : "That link couldn't be read."); } finally { setBusy(false); }
  };
  const current = (): RecipeDraft => ({ ...draft!, ingredients: ing.split("\n").map((l) => l.trim()).filter(Boolean).map(splitAmount), steps: steps.split("\n").map((l) => l.trim()).filter(Boolean) });
  const problems = draft ? draftProblems(current()) : [];

  if (!draft) {
    return (
      <div className="rimp">
        <span className="rooted__eyebrow">Your recipes</span>
        <h2>Add your own recipe</h2>
        <p className="rimp__lede">Bring in a family recipe or one you found, then scale it, plan it, shop for it and cook it step by step like any other.</p>

        <label className="rimp__label" htmlFor="rimp-paste">Paste the recipe</label>
        <textarea id="rimp-paste" className="rimp__input" rows={9} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={"Lentil soup\nServes 4\n\nIngredients\n2 cups lentils\n1 onion\n\nInstructions\n1. Cook the onion.\n2. Add lentils and simmer."} />
        <button className="btn btn--primary" disabled={pasted.trim().length < 10} onClick={() => open(parseRecipeText(pasted))}>Read this recipe</button>

        <label className="rimp__label" htmlFor="rimp-url">Or try a link</label>
        <div className="rimp__row">
          <input id="rimp-url" className="rimp__input" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" autoComplete="off" />
          <button className="btn btn--secondary" disabled={busy || !url.trim()} onClick={() => void readLink()}>{busy ? "Reading…" : "Read link"}</button>
        </div>
        <p className="rimp__fine">Most recipe sites block apps from reading their pages, so a link often won't work from here. Pasting always does.</p>
        {error && <p className="rimp__error" role="alert">{error}</p>}
        <button className="rimp__blank" onClick={() => open({ title: "", serves: 2, minutes: 30, ingredients: [], steps: [] })}>Or type one from scratch</button>
      </div>
    );
  }

  return (
    <div className="rimp">
      <span className="rooted__eyebrow">Check it over</span>
      <h2>Is this right?</h2>
      <p className="rimp__lede">Fix anything that was read wrongly, then save.</p>
      <label className="rimp__label" htmlFor="rimp-title">Name</label>
      <input id="rimp-title" className="rimp__input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} autoComplete="off" />
      <div className="rimp__two">
        <label className="rimp__label">Serves<input className="rimp__input" inputMode="numeric" value={draft.serves || ""} onChange={(e) => setDraft({ ...draft, serves: Number(e.target.value) || 0 })} /></label>
        <label className="rimp__label">Minutes<input className="rimp__input" inputMode="numeric" value={draft.minutes || ""} onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) || 0 })} /></label>
      </div>
      <label className="rimp__label" htmlFor="rimp-ing">Ingredients, one per line, amount first</label>
      <textarea id="rimp-ing" className="rimp__input" rows={7} value={ing} onChange={(e) => setIng(e.target.value)} />
      <label className="rimp__label" htmlFor="rimp-steps">Steps, one per line</label>
      <textarea id="rimp-steps" className="rimp__input" rows={7} value={steps} onChange={(e) => setSteps(e.target.value)} />
      {problems.length > 0 && <ul className="rimp__todo">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      <p className="rimp__fine"><Icon name="info" size={16} /> Your own recipes are stored on this device. Rooted hasn't reviewed them: it doesn't check them for allergens or rate them for health.</p>
      <div className="rimp__row">
        <button className="btn btn--primary" disabled={problems.length > 0} onClick={() => { const r = draftToRecipe(current()); save(r); onSaved(r); }}>Save recipe</button>
        <button className="btn btn--secondary" onClick={() => setDraft(null)}>Back</button>
      </div>
    </div>
  );
}
