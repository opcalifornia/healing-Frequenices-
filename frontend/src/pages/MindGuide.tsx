import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Aurora, Reveal, ZoomPage } from "../rooted/motion";
import { SecTabs } from "../rooted/ui";
import { LearnHub } from "../rooted/BreatheLearnHub";
import { MIND_DATA } from "../rooted/mindLessons";
import { ReframeTool } from "../rooted/ReframeTool";
import { Footer } from "../components/Footer";
import "../rooted/rooted.css";
import "../rooted/BreatheAura.css";
import "./MindGuide.css";

const TABS = [
  { id: "how", label: "How it works" },
  { id: "reframe", label: "Reframe tool" },
  { id: "lessons", label: "Lessons" },
];

const LOOP = [
  { n: "1", title: "Cue", body: "Something happens: a sound, a message, a look, a memory." },
  { n: "2", title: "Prediction", body: "Your brain guesses what it means from past experience, in a fraction of a second." },
  { n: "3", title: "Reaction", body: "Body and feelings respond to the guess: an urge, an alarm, a pull." },
  { n: "4", title: "Meaning", body: "The story you tell about it, and the setting you're in, turn the reaction up or down." },
  { n: "5", title: "Update", body: "What happens next teaches the brain what to predict next time." },
];

export default function MindGuide() {
  const navigate = useNavigate();
  const go = (to?: string) => {
    if (!to) return;
    if (to.startsWith("#")) document.getElementById(to.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    else navigate(to);
  };
  return (
    <ZoomPage className="rooted mind">
      <header className="sec-hero mind__hero">
        <Aurora />
        <div className="sec-hero__text">
          <motion.span className="rooted__eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>Learn · Your mind</motion.span>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.7 }}>Your brain learns.<br />You can teach it.</motion.h1>
          <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7 }}>
            How reward and dopamine shape what you want, how the brain learns danger after trauma, why context changes everything, and how the way you talk to yourself changes the response.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7 }} className="mind__cta">
            <button className="btn btn--primary btn--big" onClick={() => go("#reframe")}>Try a reframe</button>
            <button className="btn btn--secondary" onClick={() => go("#lessons")}>Read the lessons</button>
          </motion.div>
        </div>
      </header>

      <SecTabs tabs={TABS} />

      <section id="how" className="sec-block">
        <Reveal className="sec-block__head">
          <span className="rooted__eyebrow">How it works</span>
          <h2>The loop your brain runs all day</h2>
          <p className="rooted__lead">You can't always choose the cue. The two steps you can influence are the meaning you give it and the setting you're in, and those shape what your brain learns for next time.</p>
        </Reveal>
        <ol className="mind__loop">
          {LOOP.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 0.05} className={`mind__step ${s.n === "4" ? "mind__step--you" : ""}`}>
              <b>{s.n}</b><h3>{s.title}</h3><p>{s.body}</p>{s.n === "4" && <span className="mind__tag">Your influence is here</span>}
            </Reveal>
          ))}
        </ol>
      </section>

      <section id="reframe" className="sec-block">
        <Reveal className="sec-block__head">
          <span className="rooted__eyebrow">Tool</span>
          <h2>Take a second look</h2>
          <p className="rooted__lead">Five short steps that combine three researched skills: naming the feeling, finding another accurate reading, and talking to yourself the way you'd talk to a friend.</p>
        </Reveal>
        <Reveal><ReframeTool /></Reveal>
      </section>

      <section id="lessons" className="sec-block">
        <Reveal className="sec-block__head">
          <span className="rooted__eyebrow">Lessons</span>
          <h2>Understand the mechanism</h2>
          <p className="rooted__lead">Each lesson has an evidence rating and sources you can open. Findings from animals are labelled.</p>
        </Reveal>
        <Reveal><LearnHub data={MIND_DATA} openId={new URLSearchParams(window.location.hash.split("?")[1]?.split("#")[0] ?? "").get("lesson")} blurb="Reward, threat, context and self-talk." onTry={(l) => go(l.tryIt?.to)} /></Reveal>
        <p className="mind__fine">General education, not medical or mental-health advice, and not a substitute for care. If you are in crisis in the US, call or text 988.</p>
      </section>
      <Footer />
    </ZoomPage>
  );
}
