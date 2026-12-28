/** What's been added lately, newest first. Bump WHATS_NEW_VERSION when the list changes so the Home card shows again. */
export const WHATS_NEW_VERSION = "2026-12-b";
export const WHATS_NEW_KEY = "rooted-whats-new-seen";

export interface NewItem { title: string; body: string; to: string; area: string }

export const WHATS_NEW: NewItem[] = [
  { area: "Move", title: "Strength routines", body: "Gentle strength, a fully seated chair version, floor core and standing yoga, with new figures for every move.", to: "/move?open=strength" },
  { area: "Move", title: "Build a session", body: "Choose how long, which part of the body and how you want to move. A session is put together for you.", to: "/move#build" },
  { area: "Learn", title: "Lessons with a quick check", body: "Food, sleep and light, movement, and stillness each have seven short lessons with sources and two questions at the end.", to: "/nourish#lessons" },
  { area: "Light", title: "Your sleep and your day", body: "Sleep against your own need, when you're usually sharpest, and a light plan for crossing time zones.", to: "/light#sleep" },
  { area: "Breathe", title: "For this moment", body: "Pick what's happening, such as before something big or awake at 3am, and a short session starts.", to: "/breathe#moments" },
  { area: "Spirit", title: "Guided journal", body: "A new prompt each day, and everything you've written kept to search and reread.", to: "/spirit#journal" },
  { area: "Routines", title: "Build your own ritual", body: "Chain breathing, movement, habits, reflection and sound into one guided flow and save it.", to: "/combos#mine" },
  { area: "Nourish", title: "Meal check and your own recipes", body: "See what a meal brings for your goals, and add recipes of your own by pasting them in.", to: "/nourish#mealcheck" },
  { area: "Home", title: "Daily check-in and patterns", body: "Log energy and sleep in a tap. After ten days, see what tends to go with your better days.", to: "/insights" },
  { area: "Settings", title: "Text size", body: "Make the words bigger across the whole app.", to: "/your-data" },
];

export const hasUnseenNews = (seen: string | null | undefined) => seen !== WHATS_NEW_VERSION;
