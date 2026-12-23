/**
 * Patterns in a person's own days: which habits tend to go with better mood, energy and sleep. Pure functions over
 * plain per-day rows, so the same logic can be tested and reused. This is description, not proof: the wording and
 * the thresholds are deliberately cautious.
 */

export interface DayRow {
  day: string;
  mood?: number;
  energy?: number;
  /** How the night before this day felt, 1 to 5. */
  sleepQ?: number;
  /** Hours slept the night before this day. */
  sleepHours?: number;
  steps?: number;
  restingHr?: number;
  hrv?: number;
  /** Habits seen that day, by id from HABITS. */
  did: string[];
}

export const HABITS: Record<string, { label: string; to: string }> = {
  breath: { label: "did a breathing session", to: "/breathe" },
  move: { label: "did a movement routine", to: "/move" },
  still: { label: "meditated or did a relaxation", to: "/spirit" },
  combo: { label: "did a combo", to: "/combos" },
  light: { label: "got morning light", to: "/light" },
  water: { label: "reached your water goal", to: "/nourish#water" },
  ritual: { label: "did a ritual", to: "/rituals" },
  journal: { label: "wrote in your journal", to: "/spirit#gratitude" },
  plants: { label: "logged five or more plants", to: "/nourish#foodlog" },
  steps: { label: "walked more than your usual", to: "/move" },
  slept7: { label: "slept seven hours or more", to: "/light" },
};

/** Which habit a logged practice counts toward. */
export function habitOfKind(kind: string): string | undefined {
  if (kind.startsWith("breath:")) return "breath";
  if (kind.startsWith("move:")) return "move";
  if (kind.startsWith("combo:")) return "combo";
  if (kind === "light") return "light";
  if (["meditate", "pmr", "ground", "soundbath"].includes(kind)) return "still";
  return undefined;
}

export type Outcome = "mood" | "energy" | "sleepQ";
const OUTCOME: Record<Outcome, { noun: string; lag: boolean }> = {
  mood: { noun: "mood", lag: false },
  energy: { noun: "energy", lag: false },
  sleepQ: { noun: "sleep rating", lag: true },
};

export interface Finding {
  id: string;
  habit: string;
  outcome: Outcome;
  with: number;
  without: number;
  nWith: number;
  nWithout: number;
  /** Positive when the outcome was higher on days with the habit. */
  diff: number;
  strength: "Early pattern" | "Clearer pattern";
  text: string;
  to: string;
}

const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0; };
const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const nextDay = (day: string) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

/** Check-ins needed before any pattern is shown, and days needed on each side of a comparison. */
export const MIN_DAYS = 10;
export const MIN_SIDE = 4;

/** Add the habits that come from numbers (steps against the person's own usual, hours slept). */
export function withDerived(rows: DayRow[]): DayRow[] {
  const usual = median(rows.map((r) => r.steps).filter((x): x is number => x !== undefined));
  return rows.map((r) => {
    const did = new Set(r.did);
    if (usual > 0 && r.steps !== undefined && r.steps > usual * 1.15) did.add("steps");
    if (r.sleepHours !== undefined && r.sleepHours >= 7) did.add("slept7");
    return { ...r, did: [...did] };
  });
}

export function checkedDays(rows: DayRow[]): number {
  return rows.filter((r) => r.mood !== undefined || r.energy !== undefined || r.sleepQ !== undefined).length;
}

/**
 * Compare each habit against each outcome. A pattern is only reported when there are enough days on both sides and
 * the gap is large next to the person's normal day-to-day swing. Sleep is compared with the day before, since last
 * night's sleep is rated the next morning.
 */
export function findPatterns(input: DayRow[], max = 6): Finding[] {
  const rows = withDerived(input);
  if (checkedDays(rows) < MIN_DAYS) return [];
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const out: Finding[] = [];
  for (const habit of Object.keys(HABITS)) {
    for (const outcome of Object.keys(OUTCOME) as Outcome[]) {
      const lag = OUTCOME[outcome].lag;
      if (habit === "slept7" && outcome === "sleepQ") continue; // the same night measured twice
      const yes: number[] = [];
      const no: number[] = [];
      for (const r of rows) {
        // "slept7" already describes the night before this day, so it lines up with the same day's mood and energy.
        const target = lag ? byDay.get(nextDay(r.day)) : r;
        const v = target?.[outcome];
        if (v === undefined) continue;
        (r.did.includes(habit) ? yes : no).push(v);
      }
      if (yes.length < MIN_SIDE || no.length < MIN_SIDE) continue;
      const a = mean(yes), b = mean(no);
      const diff = a - b;
      const spread = sd([...yes, ...no]) || 1;
      if (Math.abs(diff) < 0.4 || Math.abs(diff) / spread < 0.5) continue;
      const n = yes.length + no.length;
      const strength = n >= 30 && Math.abs(diff) / spread >= 0.8 ? "Clearer pattern" : "Early pattern";
      const when = lag ? `The morning after days you ${HABITS[habit].label}` : `On days you ${HABITS[habit].label}`;
      out.push({
        id: `${habit}-${outcome}`, habit, outcome, with: a, without: b, nWith: yes.length, nWithout: no.length, diff, strength, to: HABITS[habit].to,
        text: `${when}, your ${OUTCOME[outcome].noun} averaged ${one(a)} out of 5 (${yes.length} days). Other days it averaged ${one(b)} (${no.length} days).`,
      });
    }
  }
  return out.sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff)).slice(0, max);
}

export const PATTERN_CAVEAT = "These are patterns in your own days, not proof that one thing causes another. A good mood can lead to a walk as easily as a walk to a good mood, and with only a few weeks of data some patterns show up by chance. Use them as ideas to test, not rules.";

export interface WeekStat { key: "mood" | "energy" | "sleepQ" | "sleepHours" | "steps" | "restingHr"; label: string; unit: string; now?: number; before?: number; days: number }

/** Averages for the last 7 days next to the 7 before, for whatever the person has data on. */
export function weekStats(rows: DayRow[], today: string): WeekStat[] {
  const idx = (d: string) => Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${d}T12:00:00Z`)) / 86_400_000);
  const defs: Array<[WeekStat["key"], string, string]> = [["mood", "Mood", "out of 5"], ["energy", "Energy", "out of 5"], ["sleepQ", "Sleep felt", "out of 5"], ["sleepHours", "Sleep", "hours"], ["steps", "Steps", "a day"], ["restingHr", "Resting heart rate", "bpm"]];
  return defs.map(([key, label, unit]) => {
    const pick = (lo: number, hi: number) => rows.filter((r) => idx(r.day) >= lo && idx(r.day) <= hi).map((r) => r[key]).filter((x): x is number => x !== undefined);
    const now = pick(0, 6), before = pick(7, 13);
    return { key, label, unit, now: now.length ? mean(now) : undefined, before: before.length >= 3 ? mean(before) : undefined, days: now.length };
  }).filter((s) => s.now !== undefined);
}
