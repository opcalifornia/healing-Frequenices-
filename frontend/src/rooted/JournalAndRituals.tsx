import { useMemo, useState } from "react";
import { Icon } from "../components/Icon";
import { Sheet, useToast } from "./ui";
import { useJournal, useJournalEntries } from "../store/journal";
import { todayKey } from "../store/nourish";
import { JOURNAL_PROMPTS, journalStats, lookBack, onThisDay, promptFor } from "./journalPrompts";
import { soundsLikeCrisis } from "./supportContent";
import { CrisisNudge } from "./Crisis";
import { BLOCKS, GROUPS, MAX_BLOCKS, orderBlocks, ritualProblems, type MyRitual } from "./myRitual";
import { useMyRitualStore } from "../store/myRituals";
import "./MoreTools.css";

const niceDay = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

/** A prompt for today, room to write, and everything written before, searchable. */
export function GuidedJournal() {
  const today = todayKey();
  const entries = useJournalEntries();
  const add = useJournal((s) => s.add);
  const remove = useJournal((s) => s.remove);
  const toast = useToast();
  const [promptId, setPromptId] = useState(() => promptFor(today).id);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const prompt = JOURNAL_PROMPTS.find((p) => p.id === promptId) ?? promptFor(today);
  const months = useMemo(() => lookBack(entries, query), [entries, query]);
  const past = useMemo(() => onThisDay(entries, today), [entries, today]);
  const stats = journalStats(entries);
  const save = () => {
    add(prompt.prompt, text.split(/\n+/));
    setText("");
    toast.show("Saved to your journal");
  };
  const shown = showAll || query ? months : months.slice(0, 1);

  return (
    <div className="gj">
      <div className="gj__write r-card">
        <span className="gj__eyebrow">Today's prompt</span>
        <h3>{prompt.prompt}</h3>
        <p className="gj__hint">{prompt.hint}</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="Write here. Only you can see it." aria-label={prompt.prompt} />
        {soundsLikeCrisis(text) && <CrisisNudge />}
        <div className="gj__actions">
          <button className="btn btn--primary" disabled={!text.trim()} onClick={save}>Save</button>
          <label className="gj__pick">A different prompt
            <select value={promptId} onChange={(e) => setPromptId(e.target.value)}>
              {JOURNAL_PROMPTS.map((p) => <option key={p.id} value={p.id}>{p.prompt}</option>)}
            </select>
          </label>
        </div>
        <p className="gj__fine">Kept on this device. Nothing you write here is sent anywhere unless you turn on backup in Your data.</p>
      </div>

      {past.length > 0 && (
        <div className="gj__past r-card">
          <span className="gj__eyebrow">On this day</span>
          {past.map((e, i) => <div key={i}><b>{niceDay(e.day)} · {e.prompt}</b><p>{e.lines.join(" ")}</p></div>)}
        </div>
      )}

      {entries.length > 0 && (
        <div className="gj__back">
          <div className="gj__backhead">
            <h3>Look back</h3>
            <span>{stats.entries} {stats.entries === 1 ? "entry" : "entries"} over {stats.days} {stats.days === 1 ? "day" : "days"}</span>
          </div>
          <input className="gj__search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your journal" aria-label="Search your journal" />
          {months.length === 0 && <p className="gj__hint">Nothing matches that.</p>}
          {shown.map((m) => (
            <section key={m.key} className="gj__month">
              <h4>{m.label}</h4>
              {m.entries.map((e) => (
                <article key={e.index} className="r-card gj__entry">
                  <header><span>{niceDay(e.day)} · {e.prompt}</span><button aria-label={`Delete entry from ${niceDay(e.day)}`} onClick={() => { if (window.confirm("Delete this entry? This can't be undone.")) remove(e.index); }}><Icon name="trash" size={16} /></button></header>
                  {e.lines.length > 1 ? <ul>{e.lines.map((l, i) => <li key={i}>{l}</li>)}</ul> : <p>{e.lines[0]}</p>}
                </article>
              ))}
            </section>
          ))}
          {!showAll && !query && months.length > 1 && <button className="btn btn--secondary" onClick={() => setShowAll(true)}>Show earlier months</button>}
        </div>
      )}
    </div>
  );
}

/** Pick steps from what the app already guides, name it, and save it as your own ritual. */
export function RitualBuilder({ open, onClose, editing }: { open: boolean; onClose(): void; editing?: MyRitual | null }) {
  const save = useMyRitualStore((s) => s.save);
  const toast = useToast();
  const [name, setName] = useState(editing?.name ?? "");
  const [when, setWhen] = useState<MyRitual["when"]>(editing?.when ?? "any");
  const [picked, setPicked] = useState<string[]>(editing?.blocks ?? []);
  const ordered = orderBlocks(picked);
  const problems = ritualProblems({ name, blocks: picked });
  const minutes = ordered.reduce((a, id) => a + (BLOCKS.find((b) => b.id === id)?.minutes ?? 0), 0);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : id.startsWith("l-") ? [...p.filter((x) => !x.startsWith("l-")), id] : p.length >= MAX_BLOCKS ? p : [...p, id]));
  const move = (i: number, by: number) => setPicked(() => { const n = [...ordered]; const j = i + by; if (j < 0 || j >= n.length || n[j].startsWith("l-") || n[i].startsWith("l-")) return n; [n[i], n[j]] = [n[j], n[i]]; return n; });
  return (
    <Sheet open={open} onClose={onClose} label="Build your own ritual">
      <div className="rb">
        <h2>{editing ? "Edit your ritual" : "Build your own ritual"}</h2>
        <p className="gj__hint">Choose up to {MAX_BLOCKS} steps. They run one after another, each guided on screen. Steps are adjusted to fit your profile, the same as every routine here.</p>
        <label className="rb__field">Name<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="My morning" /></label>
        <div className="mb__row"><span className="mb__label">Best time</span><div className="mb__chips">{(["any", "morning", "midday", "evening"] as const).map((w) => <button key={w} className={`chip ${when === w ? "is-on" : ""}`} aria-pressed={when === w} onClick={() => setWhen(w)}>{w === "any" ? "Any time" : w === "midday" ? "Afternoon" : w[0].toUpperCase() + w.slice(1)}</button>)}</div></div>
        {GROUPS.map((g) => (
          <div key={g} className="mb__row"><span className="mb__label">{g}</span>
            <div className="mb__chips">{BLOCKS.filter((b) => b.group === g).map((b) => <button key={b.id} className={`chip ${picked.includes(b.id) ? "is-on" : ""}`} aria-pressed={picked.includes(b.id)} onClick={() => toggle(b.id)}>{b.label}{b.minutes ? ` · ${b.minutes} min` : ""}</button>)}</div>
          </div>
        ))}
        {ordered.length > 0 && (
          <div className="rb__order">
            <span className="mb__label">Your ritual · about {minutes} min</span>
            <ol>
              {ordered.map((id, i) => (
                <li key={id}><span>{i + 1}. {BLOCKS.find((b) => b.id === id)!.label}</span>
                  {!id.startsWith("l-") && <span className="rb__moves"><button aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}>↑</button><button aria-label="Move later" disabled={i >= ordered.length - 1 || ordered[i + 1].startsWith("l-")} onClick={() => move(i, 1)}>↓</button></span>}
                </li>
              ))}
            </ol>
          </div>
        )}
        {problems.length > 0 && <p className="gj__hint" role="status">{problems.join(" ")}</p>}
        <button className="btn btn--primary btn--big" disabled={problems.length > 0} onClick={() => { save({ id: editing?.id, name, when, blocks: ordered }); toast.show("Ritual saved"); onClose(); }}>Save ritual</button>
      </div>
    </Sheet>
  );
}
