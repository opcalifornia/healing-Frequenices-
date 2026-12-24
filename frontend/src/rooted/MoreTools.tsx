import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import { Evidence, SourceLink } from "./ui";
import type { QuizQuestion } from "./breatheLessons/types";
import { AREAS, LENGTHS, POSITIONS, buildSession, type Area, type Position } from "./moveBuilder";
import type { Routine } from "./moveContent";
import { EASTMAN, NEED_OPTIONS, ROACH, VAN_DONGEN, WATSON, clock, energyWindows, jetLagPlan, sleepDebt, windowNow } from "./sleepModel";
import { useChecks, useCheckin, useHealthDays, useSleepPrefs } from "../store/checkin";
import { todayKey } from "../store/nourish";
import { useCrisis, useMoods } from "../store/support";
import { lowRun } from "./lowRun";
import { TEXT_SIZES, getTextSize, setTextSize, type TextSize } from "./textSize";
import "./MoreTools.css";

/** A couple of quick questions at the end of a lesson. No score is kept: it is only there to help the idea stick. */
export function Quiz({ questions }: { questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  return (
    <section className="qz" aria-label="Check your understanding">
      <h3 className="bl-h">Check your understanding</h3>
      {questions.map((q, i) => {
        const p = picked[i];
        return (
          <fieldset key={q.q} className="qz__q">
            <legend>{q.q}</legend>
            {q.options.map((o, j) => (
              <button key={o} type="button" className={`qz__opt ${p !== undefined && j === q.answer ? "is-right" : ""} ${p === j && j !== q.answer ? "is-wrong" : ""}`} aria-pressed={p === j} disabled={p !== undefined} onClick={() => setPicked({ ...picked, [i]: j })}>
                {p !== undefined && j === q.answer && <Icon name="check" size={16} />}{o}
              </button>
            ))}
            <p className="qz__why" role="status">{p === undefined ? "" : `${p === q.answer ? "That's right." : "Not quite."} ${q.why}`}</p>
          </fieldset>
        );
      })}
    </section>
  );
}

/** Pick a length, a body area and a position, and get a session built from the app's own moves. */
export function MoveBuilder({ seatedOnly, onStart }: { seatedOnly: boolean; onStart(r: Routine): void }) {
  const [minutes, setMinutes] = useState(5);
  const [area, setArea] = useState<Area>("all");
  const [position, setPosition] = useState<Position>("any");
  const built = useMemo(() => buildSession({ minutes, area, position, seatedOnly }), [minutes, area, position, seatedOnly]);
  const chip = <T,>(on: boolean, label: string, pick: () => void, key: T) => <button key={String(key)} className={`chip ${on ? "is-on" : ""}`} aria-pressed={on} onClick={pick}>{label}</button>;
  return (
    <div className="mb r-card">
      <div className="mb__row"><span className="mb__label">How long?</span><div className="mb__chips">{LENGTHS.map((m) => chip(minutes === m, `${m} min`, () => setMinutes(m), m))}</div></div>
      <div className="mb__row"><span className="mb__label">Which part?</span><div className="mb__chips">{AREAS.map((a) => chip(area === a.id, a.label, () => setArea(a.id), a.id))}</div></div>
      {!seatedOnly && <div className="mb__row"><span className="mb__label">How?</span><div className="mb__chips">{POSITIONS.map((p) => chip(position === p.id, p.label, () => setPosition(p.id), p.id))}</div></div>}
      {built ? (
        <>
          <p className="mb__sum"><strong>{built.name}</strong> · {built.moves.length} moves: {built.moves.slice(0, 4).map((m) => m.name.toLowerCase()).join(", ")}{built.moves.length > 4 ? " and more" : ""}.</p>
          <button className="btn btn--primary btn--big" onClick={() => onStart(built)}><Icon name="play" size={20} /> Start</button>
        </>
      ) : <p className="mb__sum">Nothing fits that combination yet. Try a different position or a longer time.</p>}
    </div>
  );
}

/** Sleep against your own need, the usual shape of your day, and a light plan for crossing time zones. */
export function SleepTools() {
  const prefs = useSleepPrefs();
  const setPrefs = useCheckin((s) => s.setSleepPrefs);
  const checks = useChecks();
  const health = useHealthDays();
  const hours = useMemo(() => {
    const out: Record<string, number | undefined> = {};
    for (const [d, h] of Object.entries(health)) out[d] = h.sleepHours;
    for (const [d, c] of Object.entries(checks)) if (c.sleepHours !== undefined) out[d] = c.sleepHours;
    return out;
  }, [checks, health]);
  const debt = sleepDebt(hours, todayKey(), prefs.need);
  const windows = energyWindows(prefs.wake, prefs.bed);
  const now = new Date();
  const current = windowNow(windows, now.getHours() * 60 + now.getMinutes());
  const [zones, setZones] = useState(6);
  const [dir, setDir] = useState<"east" | "west">("east");
  const [showJet, setShowJet] = useState(false);
  const plan = jetLagPlan(zones, dir, prefs.wake);
  const span = (r: [number, number]) => `${clock(r[0])} to ${clock(r[1])}`;

  return (
    <div className="sl">
      <div className="sl__card r-card">
        <h3>Your usual day</h3>
        <div className="sl__fields">
          <label>I usually wake at<input type="time" value={prefs.wake} onChange={(e) => e.target.value && setPrefs({ wake: e.target.value })} /></label>
          <label>and go to bed at<input type="time" value={prefs.bed} onChange={(e) => e.target.value && setPrefs({ bed: e.target.value })} /></label>
        </div>
        <span className="mb__label">Sleep I'm aiming for</span>
        <div className="mb__chips">{NEED_OPTIONS.map((n) => <button key={n} className={`chip ${prefs.need === n ? "is-on" : ""}`} aria-pressed={prefs.need === n} onClick={() => setPrefs({ need: n })}>{n} h</button>)}</div>
        <p className="sl__fine">Most adults need seven hours or more. Pick what leaves you feeling rested. <SourceLink s={WATSON} /></p>
      </div>

      <div className="sl__card r-card">
        <h3>Sleep against your need {debt && <span className={`sl__tag sl__tag--${debt.label === "On track" ? "ok" : debt.label === "A little short" ? "mid" : "low"}`}>{debt.label}</span>}</h3>
        {debt ? (
          <>
            <p>{debt.text}</p>
            {debt.label !== "On track" && <p className="sl__fine">In a lab study, people held to six hours a night for two weeks kept getting slower on attention tests, while feeling only a little sleepy. The shortfall adds up even when you feel used to it. <SourceLink s={VAN_DONGEN} /></p>}
          </>
        ) : (
          <p>This needs at least three nights of sleep hours. <Link to="/health">Bring them in from Apple Health</Link> or <Link to="/quick">type them in the Quick log</Link>.</p>
        )}
      </div>

      <div className="sl__card r-card">
        <h3>The shape of your day</h3>
        <ol className="sl__windows">
          {windows.map((w) => (
            <li key={w.id} className={`sl__win sl__win--${w.tone} ${current?.id === w.id ? "is-now" : ""}`}>
              <span className="sl__time">{clock(w.from)} to {clock(w.to)}</span>
              <strong>{w.label}{current?.id === w.id && <em> · now</em>}</strong>
              <span>{w.text}</span>
            </li>
          ))}
        </ol>
        <p className="sl__fine">This is the usual pattern for someone on a steady schedule, placed on your times. It is not a measurement of you: a short night, a heavy meal or caffeine all move it.</p>
      </div>

      <div className="sl__card r-card">
        <h3>Crossing time zones <Evidence s="Moderate" /></h3>
        <p>Light is the strongest signal your body clock gets. Getting it at the right time, and avoiding it at the wrong time, helps the clock catch up with where you've landed.</p>
        <div className="mb__row"><span className="mb__label">Which way?</span><div className="mb__chips">{(["east", "west"] as const).map((d) => <button key={d} className={`chip ${dir === d ? "is-on" : ""}`} aria-pressed={dir === d} onClick={() => setDir(d)}>{d === "east" ? "East" : "West"}</button>)}</div></div>
        <label className="sl__zones">Time zones crossed: <strong>{zones}</strong><input type="range" min={2} max={12} value={zones} onChange={(e) => setZones(Number(e.target.value))} /></label>
        {plan && (
          <>
            <p><strong>{plan.summary}</strong></p>
            <button className="btn btn--secondary" aria-expanded={showJet} onClick={() => setShowJet((s) => !s)}>{showJet ? "Hide the plan" : "Show my day-by-day plan"}</button>
            {showJet && (
              <ol className="sl__jet">
                {plan.days.map((d) => (
                  <li key={d.day}>
                    <strong>Day {d.day}{d.day === 1 ? " (arrival)" : ""}</strong>
                    <span><b>Get bright light:</b> {span(d.seek)}</span>
                    <span><b>Keep light low:</b> {span(d.avoid)}</span>
                    <small>{d.note}</small>
                  </li>
                ))}
              </ol>
            )}
            <p className="sl__fine">Times are in the place you've arrived, worked out from your usual wake time. "Bright light" means outdoors if it's daytime. How fast the clock moves each day is a rough rule of thumb and people differ, so treat the number of days as an estimate. This is a general guide from body-clock research, not medical advice.</p>
            <ul className="sl__src"><li><SourceLink s={ROACH} /></li><li><SourceLink s={EASTMAN} /></li></ul>
          </>
        )}
      </div>
    </div>
  );
}

const LOW_KEY = "rooted-lowrun-dismissed";
/** Home: after several low days, a gentle note with a way to reach support. */
export function LowRunCard() {
  const moods = useMoods();
  const show = useCrisis((s) => s.show);
  const [dismissed, setDismissed] = useState(() => { try { return localStorage.getItem(LOW_KEY) ?? undefined; } catch { return undefined; } });
  const run = lowRun(moods, todayKey(), dismissed);
  if (!run) return null;
  const close = () => { try { localStorage.setItem(LOW_KEY, todayKey()); } catch { /* private mode */ } setDismissed(todayKey()); };
  return (
    <div className="lr r-card" role="note">
      <p>{run.text}</p>
      <div className="lr__actions">
        {run.urgent && <button className="btn btn--primary btn--small" onClick={show}><Icon name="heart" size={18} /> Talk to someone now</button>}
        <Link className="btn btn--secondary btn--small" to="/support">Find support</Link>
        <Link className="btn btn--secondary btn--small" to="/learn/mind">Understand what's happening</Link>
        <button className="lr__close" onClick={close}>Not now</button>
      </div>
    </div>
  );
}

/** Text size for the whole app. */
export function TextSizeSetting() {
  const [size, setSize] = useState<TextSize>(getTextSize);
  return (
    <div className="ts" role="group" aria-label="Text size">
      {TEXT_SIZES.map((t) => <button key={t.id} className={`chip ${size === t.id ? "is-on" : ""}`} aria-pressed={size === t.id} onClick={() => { setTextSize(t.id); setSize(t.id); }}>{t.label}</button>)}
    </div>
  );
}
