import { useNavigate } from "react-router-dom";
import { Reveal } from "./motion";
import { LearnHub, type LearnData } from "./BreatheLearnHub";
import type { GlossaryTerm, Lesson, Myth } from "./breatheLessons/types";

export const learnData = (lessons: Lesson[], myths: Myth[], glossary: GlossaryTerm[]): LearnData => ({ lessons, myths, glossary, experts: [], societies: [] });

/** A section's lesson library: lessons with quizzes, myths and a glossary. */
export function SectionLessons({ id = "lessons", title, lead, blurb, data }: { id?: string; title: string; lead: string; blurb: string; data: LearnData }) {
  const navigate = useNavigate();
  const openId = new URLSearchParams(window.location.hash.split("?")[1]?.split("#")[0] ?? "").get("lesson");
  return (
    <section id={id} className="sec-block">
      <Reveal className="sec-block__head">
        <span className="rooted__eyebrow">Lessons</span>
        <h2>{title}</h2>
        <p className="rooted__lead">{lead}</p>
      </Reveal>
      <Reveal><LearnHub data={data} openId={openId} blurb={blurb} onTry={(l) => {
        const to = l.tryIt?.to;
        if (!to) return;
        navigate(to);
        const anchor = to.split("#")[1];
        if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" }), 750);
      }} /></Reveal>
    </section>
  );
}
