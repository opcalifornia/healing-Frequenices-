import type { JournalEntry } from "../store/journal";

/** Guided journal prompts. One is offered each day; people can also pick their own. */
export const JOURNAL_PROMPTS: Array<{ id: string; prompt: string; hint: string }> = [
  { id: "matter", prompt: "What mattered most today?", hint: "One moment, a person, or something you did." },
  { id: "hard", prompt: "What was hard today, and what helped?", hint: "Name it plainly. Then anything that eased it, even slightly." },
  { id: "body", prompt: "How does your body feel right now?", hint: "Scan from head to feet. No need to fix anything." },
  { id: "proud", prompt: "Something you handled better than you used to", hint: "Small counts." },
  { id: "thank", prompt: "Someone you'd like to thank, and why", hint: "You don't have to send it." },
  { id: "tomorrow", prompt: "One thing that would make tomorrow a good day", hint: "Keep it small enough to do." },
  { id: "learn", prompt: "Something you learned or noticed", hint: "About yourself, someone else, or the world." },
  { id: "let", prompt: "Something you're ready to set down", hint: "A worry, a grudge, an expectation." },
  { id: "energy", prompt: "What gave you energy today, and what took it?", hint: "Two short lists." },
  { id: "kind", prompt: "A kindness you gave or received", hint: "However small." },
  { id: "value", prompt: "What do you want to stand for this week?", hint: "A word or a sentence." },
  { id: "place", prompt: "A place where you feel at ease", hint: "Describe what you see, hear and smell there." },
  { id: "future", prompt: "A note to yourself a year from now", hint: "What do you hope is true by then?" },
  { id: "free", prompt: "Whatever is on your mind", hint: "No rules. Write until you're done." },
];

/** The prompt for a given day: steps through the list so it changes daily and repeats every two weeks. */
export function promptFor(day: string) {
  const n = Math.floor(Date.parse(`${day}T12:00:00Z`) / 86_400_000);
  const list = JOURNAL_PROMPTS.filter((p) => p.id !== "free");
  return list[((n % list.length) + list.length) % list.length];
}

export interface JournalMonth { key: string; label: string; entries: Array<JournalEntry & { index: number }> }

/** Entries newest first, grouped by month, optionally filtered by words. `index` is the position in the stored list. */
export function lookBack(entries: JournalEntry[], query = ""): JournalMonth[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const months = new Map<string, JournalMonth>();
  entries.map((e, index) => ({ ...e, index })).reverse().forEach((e) => {
    const hay = `${e.prompt} ${e.lines.join(" ")}`.toLowerCase();
    if (!words.every((w) => hay.includes(w))) return;
    const key = e.day.slice(0, 7);
    if (!months.has(key)) months.set(key, { key, label: new Date(`${key}-15T12:00:00`).toLocaleDateString("en", { month: "long", year: "numeric" }), entries: [] });
    months.get(key)!.entries.push(e);
  });
  return [...months.values()];
}

/** Entries written on this calendar day in earlier months or years. */
export function onThisDay(entries: JournalEntry[], today: string): JournalEntry[] {
  return entries.filter((e) => e.day !== today && e.day.slice(8) === today.slice(8) && e.day < today).reverse().slice(0, 3);
}

export function journalStats(entries: JournalEntry[]) {
  return { entries: entries.length, days: new Set(entries.map((e) => e.day)).size, words: entries.reduce((a, e) => a + e.lines.join(" ").split(/\s+/).filter(Boolean).length, 0) };
}
