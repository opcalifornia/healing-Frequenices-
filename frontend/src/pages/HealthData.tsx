import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ZoomPage } from "../rooted/motion";
import { Icon } from "../components/Icon";
import { importHealthFile, healthSummary, type HealthDay } from "../rooted/healthImport";
import { healthNativeAvailable, readAppleHealth } from "../rooted/healthNative";
import { downloadLocalData } from "../rooted/exportData";
import { useCheckin, useHealthDays, useHealthMeta } from "../store/checkin";
import "./Daily.css";

const COLS: Array<{ key: keyof HealthDay; label: string; unit: string }> = [
  { key: "sleepHours", label: "Sleep", unit: "h" },
  { key: "steps", label: "Steps", unit: "" },
  { key: "restingHr", label: "Resting HR", unit: "" },
  { key: "hrv", label: "HRV", unit: "ms" },
  { key: "exerciseMin", label: "Exercise", unit: "min" },
];

/** Bring in what a phone or watch already records, see exactly what was brought in, and take it out again. */
export default function HealthData() {
  const days = useHealthDays();
  const meta = useHealthMeta();
  const merge = useCheckin((s) => s.mergeHealth);
  const clear = useCheckin((s) => s.clearHealth);
  const [busy, setBusy] = useState<null | { fraction: number; records: number }>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const native = healthNativeAvailable();
  const summary = healthSummary(days);
  const recent = Object.keys(days).sort().slice(-7).reverse();

  const nice = (d?: string) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "");
  const finish = (got: Record<string, HealthDay>, source: "Apple Health file" | "Apple Health") => {
    const s = healthSummary(got);
    if (!s.days) { setError("No sleep, steps or heart data came back. In the Health app, check that Rooted is allowed to read them."); return; }
    merge(got, source);
    setDone(`Added ${s.days} days, from ${nice(s.from)} to ${nice(s.to)}.`);
  };
  const onFile = async (file?: File) => {
    if (!file) return;
    setError(""); setDone(""); setBusy({ fraction: 0, records: 0 });
    try {
      const res = await importHealthFile(file, (fraction, records) => setBusy({ fraction, records }));
      finish(res.days, "Apple Health file");
    } catch (e) {
      setError(e instanceof Error ? e.message : "That file couldn't be read.");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  };
  const onNative = async () => {
    setError(""); setDone(""); setBusy({ fraction: 0.5, records: 0 });
    try { finish(await readAppleHealth(90), "Apple Health"); } catch (e) { setError(e instanceof Error ? e.message : "Apple Health couldn't be read."); } finally { setBusy(null); }
  };

  return (
    <ZoomPage className="rooted hd">
      <header className="hd__head">
        <span className="rooted__eyebrow">Health data</span>
        <h1>Your sleep, steps and heart rate</h1>
        <p className="rooted__lead">Bring in what your iPhone or Apple Watch already records. Rooted uses it to shape your day and to show which habits go with your better days.</p>
      </header>

      <section className="hd__block r-card hd__privacy" aria-label="Privacy">
        <h2><Icon name="heart" size={20} /> Yours, and it stays here</h2>
        <ul>
          <li>Your health data is read on this device and stored on this device. It is not uploaded.</li>
          <li>Rooted keeps one small summary per day: hours asleep, steps, resting heart rate, heart rate variability and exercise minutes. Nothing else from the file is kept.</li>
          <li>Rooted does not sell health data or use it for advertising. If a research or partner programme is ever offered, you would be asked first, each time, and could say no.</li>
          <li>You can remove it below at any time.</li>
        </ul>
      </section>

      {native && (
        <section className="hd__block r-card" aria-label="Connect Apple Health">
          <h2>Connect Apple Health</h2>
          <p>Reads the last 90 days. Your iPhone will ask which kinds of data to allow. Rooted only reads; it never writes to Health here.</p>
          <button className="btn btn--primary btn--big" disabled={!!busy} onClick={onNative}>{meta ? "Update from Apple Health" : "Connect Apple Health"}</button>
        </section>
      )}

      <section className="hd__block r-card" aria-label="Import a Health export">
        <h2>{native ? "Or import a Health export file" : "Import from the Health app"}</h2>
        {!native && <p>In a browser, Apple doesn't allow a live connection, so the Health app's own export is used. The Rooted iPhone app will connect directly.</p>}
        <ol className="hd__steps">
          <li>Open the <strong>Health</strong> app on your iPhone and tap your picture in the top corner.</li>
          <li>Scroll down and tap <strong>Export All Health Data</strong>. It can take a few minutes.</li>
          <li>Save the file (<strong>export.zip</strong>) to Files, then choose it here.</li>
        </ol>
        <input ref={input} id="hd-file" className="hd__file" type="file" accept=".zip,.xml,application/zip,text/xml" onChange={(e) => void onFile(e.target.files?.[0])} />
        <label htmlFor="hd-file" className={`btn btn--primary btn--big ${busy ? "is-disabled" : ""}`}>Choose export.zip</label>
        <p className="hd__small">Large exports can take a minute or two. The file is read here and never leaves your device.</p>
      </section>

      <div aria-live="polite">
        {busy && (
          <div className="hd__block r-card">
            <p><strong>Reading your data…</strong> {busy.records > 0 && `${busy.records.toLocaleString()} records so far.`}</p>
            <div className="ins__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(busy.fraction * 100)}><i style={{ width: `${busy.fraction * 100}%` }} /></div>
          </div>
        )}
        {error && <p className="hd__error" role="alert">{error}</p>}
        {done && <p className="hd__done">{done} <Link to="/insights">See your patterns</Link></p>}
      </div>

      {meta && (
        <section className="hd__block r-card" aria-label="What's stored">
          <h2>What's stored</h2>
          <p>{summary.days} days from {meta.source}, {nice(summary.from)} to {nice(summary.to)}. Sleep on {summary.sleep} days, steps on {summary.steps}, resting heart rate on {summary.restingHr}, HRV on {summary.hrv}.</p>
          <div className="hd__table-wrap">
            <table className="hd__table">
              <thead><tr><th scope="col">Day</th>{COLS.map((c) => <th scope="col" key={c.key}>{c.label}</th>)}</tr></thead>
              <tbody>
                {recent.map((d) => (
                  <tr key={d}><th scope="row">{new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</th>
                    {COLS.map((c) => <td key={c.key}>{days[d][c.key] !== undefined ? `${days[d][c.key]!.toLocaleString()}${c.unit ? ` ${c.unit}` : ""}` : "–"}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn btn--secondary" onClick={() => { if (confirm("Remove all imported health data from Rooted on this device? Your Health app is not affected.")) { clear(); setDone(""); } }}><Icon name="trash" size={18} /> Remove health data</button>
        </section>
      )}

      <section className="hd__block r-card" aria-label="Download your data">
        <h2>Take your data with you</h2>
        <p>Download everything Rooted has stored on this device as one file: check-ins, logs, plans, lists and imported health data.</p>
        <button className="btn btn--secondary" onClick={downloadLocalData}>Download my data</button>
      </section>

      <p className="hd__small hd__foot">These numbers come from consumer devices and are estimates. Rooted doesn't diagnose anything. If a number worries you, talk with a health professional.</p>
    </ZoomPage>
  );
}
