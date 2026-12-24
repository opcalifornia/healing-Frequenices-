import type { Combo, ComboStep } from "./comboContent";

/**
 * Build-your-own rituals. People choose from blocks the app already guides, so every step keeps the same safety
 * swaps as the built-in routines (seated options, no breath holds where those aren't right). Fast breathing isn't
 * offered as a block at all.
 */
export interface Block { id: string; group: "Breathe" | "Move" | "Habit" | "Reflect" | "Listen"; label: string; minutes: number; step: ComboStep }

export const BLOCKS: Block[] = [
  { id: "b-slow", group: "Breathe", label: "Slow breathing", minutes: 2, step: { type: "breath", technique: "calm", minutes: 2 } },
  { id: "b-sigh", group: "Breathe", label: "Sighing breath", minutes: 1, step: { type: "breath", technique: "sigh", minutes: 1 } },
  { id: "b-box", group: "Breathe", label: "Box breathing", minutes: 2, step: { type: "breath", technique: "box", minutes: 2, alt: { technique: "calm", minutes: 2, when: "breathHoldCare" } } },
  { id: "b-res", group: "Breathe", label: "Six breaths a minute", minutes: 3, step: { type: "breath", technique: "resonance", minutes: 3 } },
  { id: "b-belly", group: "Breathe", label: "Belly breathing", minutes: 2, step: { type: "breath", technique: "belly", minutes: 2 } },
  { id: "m-wake", group: "Move", label: "Morning wake-up stretch", minutes: 5, step: { type: "move", routine: "wake", alt: { routine: "desk", when: "seated" } } },
  { id: "m-desk", group: "Move", label: "Desk reset", minutes: 3, step: { type: "move", routine: "desk" } },
  { id: "m-neck", group: "Move", label: "Neck and shoulders", minutes: 4, step: { type: "move", routine: "neck", alt: { routine: "chair", when: "seated" } } },
  { id: "m-bed", group: "Move", label: "Bedtime stretch", minutes: 6, step: { type: "move", routine: "bedtime", alt: { routine: "chair", when: "seated" } } },
  { id: "m-unwind", group: "Move", label: "Lying-down unwind", minutes: 6, step: { type: "move", routine: "unwind", alt: { routine: "chair", when: "seated" } } },
  { id: "h-water", group: "Habit", label: "Drink a glass of water", minutes: 1, step: { type: "check", title: "Drink a glass of water", body: "We'll log 250 ml for you.", action: "water" } },
  { id: "h-light", group: "Habit", label: "Get some daylight", minutes: 1, step: { type: "check", title: "Get some daylight", body: "Open the curtains or step outside for a few minutes. Outdoor light, even on a cloudy day, is far brighter than indoor light." } },
  { id: "h-dim", group: "Habit", label: "Dim the lights", minutes: 1, step: { type: "check", title: "Dim the lights", body: "Switch to lamps or warm, low light. Put your phone on the charger outside the bedroom if you can." } },
  { id: "h-screens", group: "Habit", label: "Screens down", minutes: 1, step: { type: "check", title: "Screens down", body: "Put your phone and laptop out of reach for the next ten minutes." } },
  { id: "h-reach", group: "Habit", label: "Reach out to someone", minutes: 1, step: { type: "check", title: "Reach out to someone", body: "Send a message or call someone you care about. No reason needed." } },
  { id: "g-ground", group: "Habit", label: "Five senses grounding", minutes: 2, step: { type: "ground" } },
  { id: "r-good", group: "Reflect", label: "Three good things", minutes: 2, step: { type: "reflect", prompt: "Three good things", lines: 3, hint: "Anything from today, however small." } },
  { id: "r-one", group: "Reflect", label: "One thing that matters today", minutes: 1, step: { type: "reflect", prompt: "One thing that matters today", lines: 1, hint: "The one thing you'd be glad to have done." } },
  { id: "r-let", group: "Reflect", label: "Something to set down", minutes: 1, step: { type: "reflect", prompt: "Something to set down for tonight", lines: 1, hint: "Write it here so you don't have to carry it to bed." } },
  { id: "l-relax", group: "Listen", label: "Finish with a relax session", minutes: 0, step: { type: "frequency", goal: "relax", title: "Carry on with a relax session" } },
  { id: "l-focus", group: "Listen", label: "Finish with a focus session", minutes: 0, step: { type: "frequency", goal: "focus", title: "Carry on with a focus session" } },
  { id: "l-sleep", group: "Listen", label: "Finish with a sleep session", minutes: 0, step: { type: "frequency", goal: "sleep", title: "Drift off with a sleep session" } },
];
export const GROUPS = ["Breathe", "Move", "Habit", "Reflect", "Listen"] as const;
export const MAX_BLOCKS = 8;

export interface MyRitual { id: string; name: string; when: Combo["when"]; blocks: string[] }

/** A listening session always goes last, and only one is kept: it carries on after the ritual ends. */
export function orderBlocks(ids: string[]): string[] {
  const known = ids.filter((id) => BLOCKS.some((b) => b.id === id));
  const listen = known.filter((id) => id.startsWith("l-"));
  return [...known.filter((id) => !id.startsWith("l-")), ...listen.slice(-1)].slice(-MAX_BLOCKS);
}

export function ritualProblems(r: Pick<MyRitual, "name" | "blocks">): string[] {
  const out: string[] = [];
  if (!r.name.trim()) out.push("Give it a name.");
  const active = orderBlocks(r.blocks).filter((id) => !id.startsWith("l-"));
  if (active.length < 2) out.push("Pick at least two steps.");
  return out;
}

/** Turn a saved ritual into something the routine player can run. */
export function toCombo(r: MyRitual): Combo {
  const steps = orderBlocks(r.blocks).map((id) => BLOCKS.find((b) => b.id === id)!.step);
  return {
    id: r.id, name: r.name.trim().slice(0, 40), tagline: "A ritual you built", when: r.when, hue: 265, hue2: 320, goals: [], evidence: "Moderate",
    why: "You chose these steps yourself. Each one is guided the same way as everywhere else in the app.",
    steps,
  };
}
