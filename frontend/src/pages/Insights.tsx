import { Link } from "react-router-dom";
import { ZoomPage } from "../rooted/motion";
import { useDayRows } from "../rooted/useDayRows";
import { MIN_DAYS, PATTERN_CAVEAT, checkedDays, findPatterns, weekStats, type DayRow } from "../rooted/insights";
import { todayKey } from "../store/nourish";
import { useHealthMeta } from "../store/checkin";
import "./Daily.css";

const STRIP: Array<{ key: "mood" | "energy" | "sleepQ"; label: string }> = [{ key: "mood", label: "Mood" }, { key: "energy", label: "Energy" }, { key: "sleepQ", label: "Sleep felt" }];

function lastDays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push(todayKey(x)); }
  return out;
}
const fmt = (v: number, key: string) => (key === "steps" ? Math.round(v).toLocaleString() : key === "restingHr" ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1));

/** Two weeks at a glance: one row per measure, one cell per day, darker for higher, with the number in the cell. */
function Strip({ rows }: { rows: DayRow[] }) {
  const days = lastDays(14);
  const by = new Map(rows.map((r) => [r.day, r]));
  return (
    <div className="ins__strip" role="table" aria-label="Your last 14 days">
      <div className="ins__strip-row ins__strip-head" role="row">
        <span role="columnheader" />
        {days.map((d) => <span key={d} role="columnheader" title={d}>{new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" })}</span>)}
      </div>
      {STRIP.map((s) => (
        <div className="ins__strip-row" role="row" key={s.key}>
          <span role="rowheader">{s.label}</span>
          {days.map((d) => {
            const v = by.get(d)?.[s.key];
            return <span key={d} role="cell" className={`ins__cell ${v ? `ins__cell--${v}` : ""}`} title={`${new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}: ${v ? `${v} of 5` : "not logged"}`}>{v ?? ""}</span>;
          })}
        </div>
      ))}
      <p className="ins__key"><span className="ins__cell ins__cell--1">1</span> low <span className="ins__cell ins__cell--3">3</span> <span className="ins__cell ins__cell--5">5</span> high · empty means not logged</p>
    </div>
  );
}

/** What your own days show: this week's numbers, the last two weeks, and habits that tend to go with better days. */
export default function Insights() {
  const rows = useDayRows();
  const have = checkedDays(rows);
  const found = findPatterns(rows);
  const stats = weekStats(rows, todayKey());
  const meta = useHealthMeta();
  return (
    <ZoomPage className="rooted ins">
      <header className="ins__head">
        <span className="rooted__eyebrow">Your patterns</span>
        <h1>What's working for you</h1>
        <p className="rooted__lead">Your check-ins next to what you did, so you can see which habits tend to go with your better days. It all stays on this device.</p>
      </header>

      {stats.length > 0 && (
        <section className="ins__block" aria-label="This week">
          <h2>This week</h2>
          <div className="ins__tiles">
            {stats.map((s) => {
              const delta = s.before !== undefined && s.now !== undefined ? s.now - s.before : undefined;
              const flat = delta === undefined || Math.abs(delta) < (s.key === "steps" ? 250 : s.key === "restingHr" ? 1 : 0.2);
              return (
                <div className="ins__tile r-card" key={s.key}>
                  <span className="ins__tile-label">{s.label}</span>
                  <strong>{fmt(s.now!, s.key)}</strong>
                  <span className="ins__tile-unit">{s.unit} · {s.days} {s.days === 1 ? "day" : "days"}</span>
                  {delta !== undefined && <span className="ins__tile-delta">{flat ? "About the same as last week" : `${delta > 0 ? "Up" : "Down"} ${fmt(Math.abs(delta), s.key)} from last week`}</span>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="ins__block" aria-label="Last 14 days">
        <h2>Last 14 days</h2>
        <div className="r-card ins__card"><Strip rows={rows} /></div>
      </section>

      <section className="ins__block" aria-label="Patterns">
        <h2>Habits and your better days</h2>
        {have < MIN_DAYS ? (
          <div className="r-card ins__card">
            <p><strong>{have} of {MIN_DAYS} check-ins so far.</strong> Patterns appear once there are {MIN_DAYS} days to compare. Checking in takes three taps on Home.</p>
            <div className="ins__progress" role="img" aria-label={`${have} of ${MIN_DAYS} check-ins`}><i style={{ width: `${(have / MIN_DAYS) * 100}%` }} /></div>
            <p><Link className="btn btn--primary" to="/quick">Check in now</Link></p>
          </div>
        ) : found.length === 0 ? (
          <div className="r-card ins__card"><p><strong>No clear pattern yet.</strong> Nothing stands out strongly enough to report, which is an honest answer. Patterns need days with a habit and days without it, so they sharpen as you keep checking in.</p></div>
        ) : (
          <ul className="ins__list">
            {found.map((f) => (
              <li key={f.id} className="r-card ins__find">
                <span className={`ins__tag ${f.strength === "Clearer pattern" ? "is-strong" : ""}`}>{f.strength}</span>
                <p>{f.text}</p>
                <div className="ins__bars" aria-hidden="true">
                  <span><i style={{ width: `${(f.with / 5) * 100}%` }} className="is-with" /><b>With</b></span>
                  <span><i style={{ width: `${(f.without / 5) * 100}%` }} /><b>Without</b></span>
                </div>
                <Link to={f.to} className="ins__go">{f.diff > 0 ? "Do it again" : "Take a look"}</Link>
              </li>
            ))}
          </ul>
        )}
        <p className="ins__caveat">{PATTERN_CAVEAT}</p>
      </section>

      <section className="ins__block" aria-label="Health data">
        <div className="r-card ins__card">
          <h3>{meta ? "Apple Health is connected" : "Add sleep, steps and heart rate"}</h3>
          <p>{meta ? `${meta.days} days of data, up to ${new Date(`${meta.to}T12:00:00`).toLocaleDateString(undefined, { month: "long", day: "numeric" })}.` : "Bring in what your iPhone or Apple Watch already records, so you don't have to type it."}</p>
          <p><Link className="btn btn--secondary" to="/health">{meta ? "Manage health data" : "Connect Apple Health"}</Link></p>
        </div>
      </section>
    </ZoomPage>
  );
}
