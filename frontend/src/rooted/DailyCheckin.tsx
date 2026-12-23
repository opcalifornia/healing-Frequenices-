import { Link } from "react-router-dom";
import { MoodCheck } from "./Crisis";
import { useCheckin, useHealthDays, useTodayCheck, type Level } from "../store/checkin";
import { todayKey } from "../store/nourish";
import "../pages/Daily.css";

export const ENERGY_WORDS = ["Drained", "Low", "Okay", "Good", "Full"];
export const SLEEP_WORDS = ["Rough", "Poor", "Okay", "Good", "Great"];

/** A row of five tappable levels with a word under the ends. */
export function LevelRow({ label, words, value, onPick }: { label: string; words: string[]; value?: number; onPick(v: Level): void }) {
  return (
    <div className="dc__row">
      <span className="dc__q">{label}</span>
      <div className="dc__levels" role="radiogroup" aria-label={label}>
        {words.map((w, i) => (
          <button key={w} type="button" role="radio" aria-checked={value === i + 1} aria-label={`${w}, ${i + 1} of 5`} title={w} className={`dc__level ${value === i + 1 ? "is-on" : ""}`} onClick={() => onPick((i + 1) as Level)}>
            <i style={{ height: `${8 + i * 5}px` }} />
          </button>
        ))}
      </div>
      <span className="dc__word" aria-hidden="true">{value ? words[value - 1] : `${words[0]} to ${words[4].toLowerCase()}`}</span>
    </div>
  );
}

/** Home's daily check-in: mood, energy and how last night's sleep felt. Three taps; the plan and the patterns page both use it. */
export function DailyCheckin({ compact = false }: { compact?: boolean }) {
  const check = useTodayCheck();
  const set = useCheckin((s) => s.setCheck);
  const health = useHealthDays()[todayKey()];
  return (
    <div className="dc">
      <MoodCheck />
      <div className="dc__more r-card">
        <LevelRow label="Energy right now" words={ENERGY_WORDS} value={check.energy} onPick={(v) => set({ energy: v })} />
        <LevelRow label="Last night's sleep" words={SLEEP_WORDS} value={check.sleep} onPick={(v) => set({ sleep: v })} />
        {health?.sleepHours !== undefined && <p className="dc__note">Apple Health recorded {health.sleepHours} hours asleep.</p>}
        {!compact && (
          <p className="dc__links">
            <Link to="/insights">See your patterns</Link>
            <Link to="/quick">Quick log</Link>
          </p>
        )}
      </div>
    </div>
  );
}
