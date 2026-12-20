import { useState } from "react";
import { Icon } from "../components/Icon";
import { useActiveProfile } from "../store/user";
import { useCrisis } from "../store/support";
import { useMyReframes, useReframes } from "../store/reframes";

export const FEELINGS = ["Anxious", "Angry", "Sad", "Ashamed", "Hurt", "Overwhelmed", "Lonely", "Numb", "Frustrated", "Afraid"];

/** The questions for the step-back stage, written to the person by name. */
export function stepBackPrompts(name: string): string[] {
  const n = name.trim() || "friend";
  return [
    `${n}, what else could explain this that also fits the facts?`,
    `${n}, what would you say to a friend who told you this story?`,
    `${n}, how much will this matter in a week? In a year?`,
  ];
}

const STEPS = ["The facts", "The feeling", "The story", "Step back", "Next step"] as const;

/**
 * A five-step reframe: facts, feeling, the story your mind tells, a second look written to yourself by name, and one
 * small next step. Built from reappraisal, naming feelings and distanced self-talk. Notes stay on this device.
 */
export function ReframeTool() {
  const profile = useActiveProfile();
  const name = profile?.name && profile.name !== "Guest" ? profile.name : "";
  const add = useReframes((s) => s.add);
  const remove = useReframes((s) => s.remove);
  const past = useMyReframes();
  const showCrisis = useCrisis((s) => s.show);
  const [step, setStep] = useState(0);
  const [facts, setFacts] = useState("");
  const [feelings, setFeelings] = useState<string[]>([]);
  const [story, setStory] = useState("");
  const [other, setOther] = useState("");
  const [next, setNext] = useState("");
  const [saved, setSaved] = useState(false);

  const ok = [facts.trim().length > 2, feelings.length > 0, story.trim().length > 2, other.trim().length > 2, true][step];
  const reset = () => { setStep(0); setFacts(""); setFeelings([]); setStory(""); setOther(""); setNext(""); setSaved(false); };
  const save = () => { add({ facts: facts.trim(), feelings, story: story.trim(), other: other.trim(), next: next.trim() }); setSaved(true); };
  const toggle = (f: string) => setFeelings((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  return (
    <div className="r-card rf">
      {!saved ? (
        <>
          <ol className="rf__steps" aria-label="Steps">
            {STEPS.map((s, i) => <li key={s} className={i === step ? "is-on" : i < step ? "is-done" : ""} aria-current={i === step ? "step" : undefined}>{s}</li>)}
          </ol>
          {step === 0 && (
            <label className="rf__q">What happened? Just the facts, as a camera would record them.
              <textarea value={facts} onChange={(e) => setFacts(e.target.value)} rows={3} placeholder="My friend didn't reply to my message for two days." />
            </label>
          )}
          {step === 1 && (
            <div className="rf__q">
              <span>Name what you feel. Putting a feeling into words is linked with a quieter alarm response.</span>
              <div className="rf__chips" role="group" aria-label="Feelings">
                {FEELINGS.map((f) => <button key={f} className={`chip ${feelings.includes(f) ? "is-on" : ""}`} aria-pressed={feelings.includes(f)} onClick={() => toggle(f)}>{f}</button>)}
              </div>
            </div>
          )}
          {step === 2 && (
            <label className="rf__q">What story is your mind telling about it?
              <textarea value={story} onChange={(e) => setStory(e.target.value)} rows={3} placeholder="They're upset with me. I must have done something wrong." />
            </label>
          )}
          {step === 3 && (
            <div className="rf__q">
              <span>Now step back and answer as you would for a friend{name ? `, using your own name` : ""}.</span>
              <ul className="rf__prompts">{stepBackPrompts(name).map((p) => <li key={p}>{p}</li>)}</ul>
              <label className="visually-hidden" htmlFor="rf-other">Another way to see it</label>
              <textarea id="rf-other" value={other} onChange={(e) => setOther(e.target.value)} rows={4} placeholder={`${name || "You"} could be busy or overwhelmed. Two days of quiet isn't proof of anything. A friend would tell me to check in kindly.`} />
              <p className="rf__fine">It has to be true to help. You're looking for a fuller reading, not a prettier one.</p>
            </div>
          )}
          {step === 4 && (
            <label className="rf__q">One small next step (optional).
              <textarea value={next} onChange={(e) => setNext(e.target.value)} rows={2} placeholder="Send a short, kind check-in tomorrow morning." />
            </label>
          )}
          <div className="rf__nav">
            {step > 0 && <button className="btn btn--secondary" onClick={() => setStep(step - 1)}>Back</button>}
            {step < 4 ? <button className="btn btn--primary" disabled={!ok} onClick={() => setStep(step + 1)}>Next</button> : <button className="btn btn--primary" onClick={save}><Icon name="check" size={18} /> Save my reframe</button>}
          </div>
        </>
      ) : (
        <div className="rf__done">
          <h3>Saved. Here's your second look.</h3>
          <p className="rf__pair"><span>The story</span>{story}</p>
          <p className="rf__pair rf__pair--new"><span>Another way to see it</span>{other}</p>
          {next && <p className="rf__pair"><span>Next step</span>{next}</p>}
          <button className="btn btn--secondary" onClick={reset}>Do another</button>
        </div>
      )}
      <p className="rf__safe">This is a thinking tool for everyday stress. It is not therapy, and it isn't meant for working through trauma on your own. If things feel too heavy, <button className="rf__link" onClick={showCrisis}>get support now</button>.</p>
      {past.length > 0 && (
        <details className="rf__past">
          <summary>Your past reframes ({past.length}), saved only on this device</summary>
          <ul>
            {past.map((r) => (
              <li key={r.id}>
                <div><small>{new Date(r.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {r.feelings.join(", ")}</small><p><b>Story:</b> {r.story}</p><p><b>Second look:</b> {r.other}</p></div>
                <button className="icon-btn" onClick={() => remove(r.id)} aria-label="Delete this reframe"><Icon name="trash" size={18} /></button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
