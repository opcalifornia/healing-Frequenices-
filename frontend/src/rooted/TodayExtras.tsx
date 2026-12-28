import { Link } from "react-router-dom";
import { todayExtras } from "./todayExtras";
import { dayKey } from "./ritualLogic";
import { RITUALS } from "./rituals";
import { useRitualLog, useRitualPrefs } from "../store/rituals";
import { useMyPlan } from "../store/mealPlan";
import { recipeById } from "./mealPlan";
import { useWatched } from "../store/video";
import { useCatalog } from "../store/catalog";
import { continueWatching } from "./videoLogic";
import { useReadLessons } from "../store/lessons";
import { LEARN_DATA } from "./breatheLessons";
import { MIND_DATA } from "./mindLessons";
import { NOURISH_LESSONS } from "./lessons/nourish";
import { LIGHT_LESSONS } from "./lessons/light";
import { MOVE_LESSONS } from "./lessons/move";
import { SPIRIT_LESSONS } from "./lessons/spirit";

const LESSONS = [
  ...LEARN_DATA.lessons.map((l) => ({ id: l.id, title: l.title, to: `/breathe?lesson=${l.id}#learnmore` })),
  ...MIND_DATA.lessons.map((l) => ({ id: l.id, title: l.title, to: `/learn/mind?lesson=${l.id}#lessons` })),
  ...([[NOURISH_LESSONS, "/nourish"], [LIGHT_LESSONS, "/light"], [MOVE_LESSONS, "/move"], [SPIRIT_LESSONS, "/spirit"]] as const).flatMap(([ls, base]) => ls.map((l) => ({ id: l.id, title: l.title, to: `${base}?lesson=${l.id}#lessons` }))),
];
const NAMES = Object.fromEntries(RITUALS.map((r) => [r.id, r.name]));

/** Home: the things you've already started, so there's one place to carry on from. */
export function TodayExtras({ hideRituals = false }: { hideRituals?: boolean }) {
  const prefs = useRitualPrefs();
  const log = useRitualLog();
  const plan = useMyPlan();
  const watched = useWatched();
  const catalog = useCatalog();
  const read = useReadLessons();
  const now = new Date();
  const today = dayKey(now);
  const dinnerId = plan[today]?.dinner?.recipeId;
  const dinner = recipeById(dinnerId);
  const cont = catalog ? continueWatching(catalog, watched)[0] : undefined;
  const items = todayExtras({
    nowMin: now.getHours() * 60 + now.getMinutes(),
    today,
    rituals: hideRituals ? undefined : { onboarded: prefs.onboarded, times: prefs.times, enabled: prefs.enabled, log, names: NAMES },
    dinner: dinner ? { id: dinner.id, title: dinner.title, minutes: dinner.minutes } : null,
    watching: cont ? { title: cont.item.title, sub: cont.item.sub, entry: cont.entry } : null,
    lessons: { read, all: LESSONS },
  });
  if (!items.length) return null;
  return (
    <section className="hub__extras" aria-label="Pick up where you left off">
      <span className="rooted__eyebrow">Pick up where you left off</span>
      <ul>
        {items.map((x) => (
          <li key={x.id}><Link to={x.to} className="hub__extra"><small>{x.kind}</small><strong>{x.title}</strong><span>{x.sub}</span></Link></li>
        ))}
      </ul>
    </section>
  );
}
