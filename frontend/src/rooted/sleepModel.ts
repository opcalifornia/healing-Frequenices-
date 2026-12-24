import type { Source } from "./pantryContent";
import type { Strength } from "../learn/brainContent";

/**
 * Sleep need, sleep debt, the usual shape of alertness through a day, and a light plan for crossing time zones.
 * These are general patterns from sleep research applied to a person's own numbers. They are estimates, not
 * measurements, and the screen that shows them says so.
 */
export const WATSON: Source = { text: "Watson NF et al. Recommended Amount of Sleep for a Healthy Adult: A Joint Consensus Statement. Sleep, 2015", url: "https://doi.org/10.5665/sleep.4716" };
export const VAN_DONGEN: Source = { text: "Van Dongen HPA et al. The cumulative cost of additional wakefulness. Sleep, 2003", url: "https://doi.org/10.1093/sleep/26.2.117" };
export const EASTMAN: Source = { text: "Eastman CI, Burgess HJ. How to Travel the World Without Jet Lag. Sleep Medicine Clinics, 2009", url: "https://doi.org/10.1016/j.jsmc.2009.02.006" };

export const ROACH: Source = { text: "Roach GD, Sargent C. Interventions to Minimize Jet Lag After Westward and Eastward Flight. Frontiers in Physiology, 2019", url: "https://doi.org/10.3389/fphys.2019.00927" };

export const DEFAULT_NEED = 8;
export const NEED_OPTIONS = [7, 7.5, 8, 8.5, 9];

export interface SleepDebt {
  nights: number;
  average: number;
  /** Hours short of the person's need over the nights counted. Never negative: extra sleep doesn't bank ahead. */
  debt: number;
  shortNights: number;
  label: "On track" | "A little short" | "Running short";
  text: string;
}

/** Sleep over the last 14 days against the person's own need. Returns null with fewer than 3 nights of data. */
export function sleepDebt(hoursByDay: Record<string, number | undefined>, today: string, need = DEFAULT_NEED): SleepDebt | null {
  const t = Date.parse(`${today}T12:00:00Z`);
  const recent = Object.entries(hoursByDay).filter(([d, h]) => h !== undefined && (t - Date.parse(`${d}T12:00:00Z`)) / 86_400_000 >= 0 && (t - Date.parse(`${d}T12:00:00Z`)) / 86_400_000 < 14).map(([, h]) => h as number);
  if (recent.length < 3) return null;
  const average = recent.reduce((a, b) => a + b, 0) / recent.length;
  const debt = Math.max(0, recent.reduce((a, h) => a + (need - h), 0));
  const shortNights = recent.filter((h) => h < need - 1).length;
  const perNight = debt / recent.length;
  const label = perNight < 0.25 ? "On track" : perNight < 1 ? "A little short" : "Running short";
  const one = (n: number) => (Math.round(n * 10) / 10).toString();
  const text = label === "On track"
    ? `You've averaged ${one(average)} hours over ${recent.length} nights, close to the ${one(need)} you're aiming for.`
    : `You've averaged ${one(average)} hours over ${recent.length} nights. Against ${one(need)} a night, that's about ${one(debt)} hours short in total.`;
  return { nights: recent.length, average, debt, shortNights, label, text };
}

const mins = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return ((h * 60 + (m || 0)) % 1440 + 1440) % 1440; };
export const clock = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(x / 60); return `${h % 12 === 0 ? 12 : h % 12}:${String(x % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };

export interface Window { id: "inertia" | "peak1" | "dip" | "peak2" | "winddown"; label: string; from: number; to: number; text: string; tone: "low" | "high" | "rest" }

/**
 * The usual shape of alertness across a day for someone on a regular schedule, placed on their own wake and bed
 * times. Real days vary with sleep, food, light and caffeine.
 */
export function energyWindows(wake: string, bed: string): Window[] {
  const w = mins(wake);
  let b = mins(bed);
  if (b <= w) b += 1440;
  const awake = b - w;
  const at = (f: number) => w + awake * f;
  return [
    { id: "inertia", label: "Waking up", from: w, to: w + 45, tone: "low", text: "Grogginess after waking is normal and usually clears within the first half hour or so. Daylight helps." },
    { id: "peak1", label: "Morning focus", from: at(0.12), to: at(0.36), tone: "high", text: "For most people this is the clearest stretch of the day. A good place for work that needs thought." },
    { id: "dip", label: "Afternoon dip", from: at(0.44), to: at(0.58), tone: "low", text: "A dip in alertness in the early afternoon is part of the body clock, not only lunch. A walk or daylight suits it better than a hard task." },
    { id: "peak2", label: "Second wind", from: at(0.62), to: at(0.82), tone: "high", text: "Alertness usually rises again in the late afternoon and early evening. Many people find movement feels easiest here." },
    { id: "winddown", label: "Wind down", from: b - 120, to: b, tone: "rest", text: "The body starts preparing for sleep about two hours before your usual bedtime. Dim, warm light helps it along." },
  ];
}
export const windowNow = (ws: Window[], nowMin: number): Window | undefined => ws.find((x) => { const n = nowMin < ws[0].from ? nowMin + 1440 : nowMin; return n >= x.from && n < x.to; });

/* ---------------- Crossing time zones ---------------- */
export interface JetDay { day: number; seek: [number, number]; avoid: [number, number]; left: number; note: string }
export interface JetPlan { direction: "east" | "west"; zones: number; later: boolean; hours: number; shiftPerDay: number; days: JetDay[]; summary: string; evidence: Strength }

/**
 * A day-by-day light plan in destination time. The body clock's low point sits roughly three hours before the
 * usual wake time (about 4am for someone who sleeps 11pm to 7am). Light in the three hours after that point pulls
 * the clock earlier; light in the three hours before it pushes the clock later (Roach and Sargent 2019). Flying
 * east you need the clock earlier (about an hour a day); flying west, later (about an hour and a half a day).
 * Crossing more than eight zones east is treated as going west the long way round, which the body finds easier.
 */
export function jetLagPlan(zones: number, direction: "east" | "west", wake: string): JetPlan | null {
  const n = Math.round(Math.abs(zones));
  if (n < 2 || n > 12) return null;
  const later = direction === "west" || n > 8;
  const hours = direction === "east" && n > 8 ? 24 - n : n;
  const rate = later ? 1.5 : 1;
  // Where the body-clock low point falls on the destination's clock on arrival: home low point, read on a clock
  // that is n hours ahead (east) or behind (west).
  const startLow = mins(wake) - 180 + (direction === "east" ? n : -n) * 60;
  const total = Math.ceil(hours / rate);
  const days: JetDay[] = [];
  for (let d = 0; d <= total; d++) {
    const moved = Math.min(hours, d * rate);
    const low = startLow + (later ? moved : -moved) * 60;
    const left = Math.round((hours - moved) * 10) / 10;
    days.push({
      day: d + 1,
      seek: later ? [low - 180, low] : [low, low + 180],
      avoid: later ? [low, low + 180] : [low - 180, low],
      left,
      note: left === 0 ? "Your body clock should be close to local time. Keep to local light and meal times." : `About ${left} hour${left === 1 ? "" : "s"} still to shift.`,
    });
  }
  return {
    direction, zones: n, later, hours, shiftPerDay: rate, days, evidence: "Moderate",
    summary: `Crossing ${n} time zones ${direction}, the body clock needs to move ${later ? "later" : "earlier"} by about ${hours} hours. At roughly ${rate === 1 ? "an hour" : "an hour and a half"} a day, expect about ${total} days.`,
  };
}
