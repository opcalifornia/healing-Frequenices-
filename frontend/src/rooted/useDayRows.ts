import { useMemo } from "react";
import { useUser } from "../store/user";
import { useMoods } from "../store/support";
import { useChecks, useHealthDays } from "../store/checkin";
import { usePracticeLog } from "../store/practice";
import { useNourish, useWaterGoal } from "../store/nourish";
import { useRitualLog } from "../store/rituals";
import { useJournalEntries } from "../store/journal";
import { useMyLog } from "../store/foodLog";
import { habitOfKind, type DayRow } from "./insights";

const NONE: Record<string, number> = {};

/** Everything the app knows about each day, gathered from every section into one row per day. */
export function useDayRows(): DayRow[] {
  const p = useUser((s) => s.activeProfileId) ?? "guest";
  const moods = useMoods();
  const checks = useChecks();
  const health = useHealthDays();
  const practice = usePracticeLog();
  const water = useNourish((s) => s.water[p]) ?? NONE;
  const goal = useWaterGoal();
  const rituals = useRitualLog();
  const journal = useJournalEntries();
  const food = useMyLog();
  return useMemo(() => {
    const rows = new Map<string, DayRow>();
    const at = (day: string) => { let r = rows.get(day); if (!r) rows.set(day, (r = { day, did: [] })); return r; };
    const did = (day: string, habit?: string) => { if (habit && !at(day).did.includes(habit)) at(day).did.push(habit); };
    for (const [d, m] of Object.entries(moods)) at(d).mood = m;
    for (const [d, c] of Object.entries(checks)) { const r = at(d); r.energy = c.energy; r.sleepQ = c.sleep; if (c.sleepHours !== undefined) r.sleepHours = c.sleepHours; if (c.steps !== undefined) r.steps = c.steps; }
    for (const [d, h] of Object.entries(health)) { const r = at(d); r.sleepHours ??= h.sleepHours; r.steps ??= h.steps; r.restingHr = h.restingHr; r.hrv = h.hrv; }
    for (const e of practice) did(e.day, habitOfKind(e.kind));
    for (const [d, ml] of Object.entries(water)) if (ml >= goal) did(d, "water");
    for (const [d, r] of Object.entries(rituals)) if (Object.values(r).some((x) => x?.drink || x?.session)) did(d, "ritual");
    for (const e of journal) did(e.day, "journal");
    for (const [d, l] of Object.entries(food)) if ((l.plants?.length ?? 0) >= 5) did(d, "plants");
    return [...rows.values()].sort((a, b) => a.day.localeCompare(b.day));
  }, [moods, checks, health, practice, water, goal, rituals, journal, food]);
}
