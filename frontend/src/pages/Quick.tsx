import { useState } from "react";
import { Link } from "react-router-dom";
import { ZoomPage } from "../rooted/motion";
import { Icon } from "../components/Icon";
import { DailyCheckin } from "../rooted/DailyCheckin";
import { useNourish, useWater, useWaterGoal, todayKey } from "../store/nourish";
import { usePractice, usePracticeLog } from "../store/practice";
import { useCheckin, useHealthDays, useTodayCheck } from "../store/checkin";
import "./Daily.css";

/** Things people do away from the app, logged with one tap so the day's picture is complete. */
export const QUICK_DONE: Array<{ kind: string; label: string; minutes: number }> = [
  { kind: "move:walk", label: "Went for a walk", minutes: 10 },
  { kind: "move:own", label: "Exercised or stretched", minutes: 15 },
  { kind: "light", label: "Got morning light", minutes: 10 },
  { kind: "breath:own", label: "Did some breathing", minutes: 2 },
  { kind: "meditate", label: "Meditated or prayed", minutes: 5 },
];

/** One screen to log the day in a few taps. It is also where a Home Screen shortcut or widget lands. */
export default function Quick() {
  const water = useWater();
  const goal = useWaterGoal();
  const addWater = useNourish((s) => s.addWater);
  const log = usePractice((s) => s.log);
  const entries = usePracticeLog();
  const today = todayKey();
  const done = new Set(entries.filter((e) => e.day === today).map((e) => e.kind));
  const check = useTodayCheck();
  const set = useCheckin((s) => s.setCheck);
  const health = useHealthDays()[today];
  const [hours, setHours] = useState(check.sleepHours !== undefined ? String(check.sleepHours) : "");
  const [steps, setSteps] = useState(check.steps !== undefined ? String(check.steps) : "");
  const num = (s: string, lo: number, hi: number) => { const v = Number(s); return s.trim() !== "" && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined; };

  return (
    <ZoomPage className="rooted ql">
      <header className="ql__head">
        <span className="rooted__eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
        <h1>Quick log</h1>
        <p className="rooted__lead">A few taps to record today. It shapes your plan and feeds your patterns. Everything stays on this device.</p>
      </header>

      <section className="ql__block" aria-label="How you are">
        <DailyCheckin compact />
      </section>

      <section className="ql__block r-card" aria-label="Water">
        <h2>Water</h2>
        <p className="ql__big">{(water / 1000).toFixed(2).replace(/0$/, "")} <small>of {(goal / 1000).toFixed(1)} L</small></p>
        <div className="ql__bar" role="img" aria-label={`${Math.round(Math.min(1, water / goal) * 100)} percent of today's water goal`}><i style={{ width: `${Math.min(1, water / goal) * 100}%` }} /></div>
        <div className="ql__chips">
          <button className="btn btn--primary" onClick={() => addWater(250)}><Icon name="plus" size={18} /> A glass</button>
          <button className="btn btn--secondary" onClick={() => addWater(500)}>A bottle</button>
          {water > 0 && <button className="btn btn--secondary" onClick={() => addWater(-250)}>Undo a glass</button>}
        </div>
      </section>

      <section className="ql__block r-card" aria-label="What you did">
        <h2>Today I…</h2>
        <div className="ql__done">
          {QUICK_DONE.map((q) => (
            <button key={q.kind} className={`ql__tick ${done.has(q.kind) ? "is-on" : ""}`} aria-pressed={done.has(q.kind)} disabled={done.has(q.kind)} onClick={() => log(q.kind, q.minutes)}>
              <span className="ql__box">{done.has(q.kind) && <Icon name="check" size={16} />}</span>{q.label}
            </button>
          ))}
        </div>
      </section>

      <section className="ql__block r-card" aria-label="Sleep and steps">
        <h2>Sleep and steps</h2>
        {health && (health.sleepHours !== undefined || health.steps !== undefined) ? (
          <p className="ql__sub">From Apple Health today: {[health.sleepHours !== undefined && `${health.sleepHours} hours asleep`, health.steps !== undefined && `${health.steps.toLocaleString()} steps`].filter(Boolean).join(", ")}. Type a number below only to correct it.</p>
        ) : (
          <p className="ql__sub">Type them here, or <Link to="/health">bring them in from Apple Health</Link>.</p>
        )}
        <div className="ql__fields">
          <label>Hours slept<input inputMode="decimal" value={hours} placeholder="7.5" onChange={(e) => { setHours(e.target.value); set({ sleepHours: num(e.target.value, 0, 18) }); }} /></label>
          <label>Steps<input inputMode="numeric" value={steps} placeholder="6000" onChange={(e) => { setSteps(e.target.value); set({ steps: num(e.target.value, 0, 150000) }); }} /></label>
        </div>
      </section>

      <p className="ql__foot"><Link className="btn btn--secondary" to="/">Back to today</Link> <Link className="btn btn--secondary" to="/insights">Your patterns</Link></p>
    </ZoomPage>
  );
}
