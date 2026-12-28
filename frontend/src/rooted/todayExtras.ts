import type { RitualLog, RitualTimes } from "./ritualLogic";
import { niceTime, ritualNow } from "./ritualLogic";
import type { WatchEntry } from "./videoLogic";

/** A "pick up where you left off" card on Home, drawn from what the person has already set up or started. */
export interface Extra {
  id: string;
  kind: "Ritual" | "Dinner" | "Watching" | "Lesson";
  title: string;
  sub: string;
  to: string;
}

export interface ExtrasInput {
  nowMin: number;
  today: string;
  rituals?: { onboarded: boolean; times: RitualTimes; enabled: Record<string, boolean>; log: RitualLog; names: Record<string, string> };
  dinner?: { id: string; title: string; minutes: number } | null;
  watching?: { title: string; sub: string; entry: WatchEntry } | null;
  lessons?: { read: string[]; all: Array<{ id: string; title: string; to: string }> };
}

/** Up to four cards, in the order they matter through the day. Nothing is shown for things the person hasn't started. */
export function todayExtras(i: ExtrasInput): Extra[] {
  const out: Extra[] = [];
  if (i.rituals?.onboarded) {
    const id = ritualNow(i.nowMin, i.rituals.times);
    const done = i.rituals.log[i.today]?.[id];
    if (i.rituals.enabled[id] !== false && !(done?.drink && done?.session)) {
      out.push({ id: `ritual-${id}`, kind: "Ritual", title: `${i.rituals.names[id] ?? id} ritual`, sub: `${niceTime(i.rituals.times[id])}${done?.drink ? " · drink done, session left" : done?.session ? " · session done, drink left" : ""}`, to: `/rituals/${id}` });
    }
  }
  if (i.dinner) out.push({ id: `dinner-${i.dinner.id}`, kind: "Dinner", title: i.dinner.title, sub: `Tonight · ${i.dinner.minutes} min`, to: `/nourish?recipe=${i.dinner.id}` });
  if (i.watching) {
    const left = Math.max(1, Math.round((i.watching.entry.d - i.watching.entry.t) / 60));
    out.push({ id: "watching", kind: "Watching", title: i.watching.title, sub: `${i.watching.sub} · ${left} min left`, to: "/shows" });
  }
  if (i.lessons && i.lessons.read.length > 0) {
    // Carry on from the lesson read most recently, so someone working through one library stays in it.
    const all = i.lessons.all;
    const last = [...i.lessons.read].reverse().find((r) => all.some((l) => l.id === r));
    const from = Math.max(0, all.findIndex((l) => l.id === last));
    const next = [...all.slice(from), ...all.slice(0, from)].find((l) => !i.lessons!.read.includes(l.id));
    if (next) out.push({ id: `lesson-${next.id}`, kind: "Lesson", title: next.title, sub: `Next lesson · ${i.lessons.read.filter((r) => i.lessons!.all.some((l) => l.id === r)).length} of ${i.lessons.all.length} read`, to: next.to });
  }
  return out.slice(0, 4);
}
