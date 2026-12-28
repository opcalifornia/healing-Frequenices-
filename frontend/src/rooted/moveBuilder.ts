import { ROUTINES, type Move, type Routine } from "./moveContent";
import { ROUTINE_MUSCLES, type Muscle } from "./MuscleMap";

/** Build a movement session to fit the time, the body area and whether someone wants to stand, sit or be on the floor. */
export type Area = "all" | "neck" | "back" | "legs";
export type Position = "any" | "standing" | "seated" | "floor";

export const AREAS: Array<{ id: Area; label: string; muscles: Muscle[] }> = [
  { id: "all", label: "Whole body", muscles: [] },
  { id: "neck", label: "Neck and shoulders", muscles: ["neck", "shoulders", "upperBack", "chest", "arms"] },
  { id: "back", label: "Back and hips", muscles: ["lowerBack", "hips", "glutes", "core"] },
  { id: "legs", label: "Legs and balance", muscles: ["quads", "hamstrings", "calves", "glutes"] },
];
export const POSITIONS: Array<{ id: Position; label: string }> = [{ id: "any", label: "Any" }, { id: "standing", label: "Standing" }, { id: "seated", label: "Seated" }, { id: "floor", label: "On the floor" }];
export const LENGTHS = [3, 5, 10, 15];

/** How each routine is done. Walking isn't used as a building block: it has its own timer. */
const POSITION_OF: Record<string, Exclude<Position, "any">> = {
  wake: "standing", taichi: "standing", taichi2: "standing", brocades: "standing", brocades2: "standing", balance: "standing", rise: "seated",
  strength: "standing", standingyoga: "standing", chairstrength: "seated", core: "floor",
  desk: "seated", chair: "seated", neck: "seated", yoga: "floor", flooryoga: "floor", bedtime: "floor", unwind: "floor", hips: "floor",
};

export interface BuildOptions { minutes: number; area: Area; position: Position; seatedOnly?: boolean }

const share = (id: string, want: Muscle[]) => {
  const have = ROUTINE_MUSCLES[id]?.muscles ?? [];
  return want.length ? have.filter((m) => want.includes(m)).length / Math.max(1, have.length) : 1;
};

/**
 * Pick moves from the existing routines, best matching routine first, taking turns between routines so the session
 * is varied, until the time is filled. Every move keeps its own cue, figure and easier option.
 */
export function buildSession(o: BuildOptions, routines: Routine[] = ROUTINES): Routine | null {
  const want = AREAS.find((a) => a.id === o.area)?.muscles ?? [];
  const position = o.seatedOnly ? "seated" : o.position;
  const pool = routines
    .filter((r) => POSITION_OF[r.id] && (position === "any" || POSITION_OF[r.id] === position))
    .map((r) => ({ r, fit: share(r.id, want) }))
    .filter((x) => x.fit > (want.length ? 0.34 : 0))
    .sort((a, b) => b.fit - a.fit || a.r.minutes - b.r.minutes);
  if (!pool.length) return null;
  const target = o.minutes * 60;
  const queues = pool.map((x) => [...x.r.moves]);
  const picked: Move[] = [];
  const seen = new Set<string>();
  let total = 0;
  for (let round = 0; total < target && queues.some((q) => q.length); round++) {
    for (const q of queues) {
      const m = q.shift();
      if (!m || seen.has(m.name)) continue;
      // Don't overshoot by more than half a minute; a shorter move later may still fit.
      if (total + m.secs > target + 30) continue;
      seen.add(m.name);
      picked.push(m);
      total += m.secs;
      if (total >= target) break;
    }
  }
  if (!picked.length) return null;
  const area = AREAS.find((a) => a.id === o.area)!;
  return {
    id: "built",
    name: `Your ${Math.max(1, Math.round(total / 60))}-minute ${area.id === "all" ? "session" : area.label.toLowerCase() + " session"}`,
    minutes: Math.max(1, Math.round(total / 60)),
    when: "Built for you just now.",
    kind: "stretch",
    hue: 150,
    moves: picked,
  };
}
