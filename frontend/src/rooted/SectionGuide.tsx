import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { Sheet } from "./ui";

export interface GuideFeature { title: string; tab: string; to: string; body: string; tip: string }
export interface GuideContent { key: string; label: string; title: string; lede: string; features: GuideFeature[]; honest: string[] }

/** A "how this section works" tour, opened once for newcomers and any time from a button. */
export function SectionGuide({ guide, open, onClose, onGo }: { guide: GuideContent; open: boolean; onClose(): void; onGo(to: string): void }) {
  return (
    <Sheet open={open} onClose={onClose} label={guide.title}>
      <div className="sguide">
        <span className="rooted__eyebrow">{guide.label}</span>
        <h2>{guide.title}</h2>
        <p className="sguide__lede">{guide.lede}</p>
        <ol className="sguide__list">
          {guide.features.map((f) => (
            <li key={f.title}>
              <div className="sguide__top"><span className="sguide__tab">{f.tab}</span><strong>{f.title}</strong></div>
              <p>{f.body}</p>
              <p className="sguide__tip"><Icon name="info" size={15} /> {f.tip}</p>
              <button className="btn btn--secondary btn--small" onClick={() => { onClose(); onGo(f.to); }}>Open {f.title}</button>
            </li>
          ))}
        </ol>
        <section className="sguide__honest">
          <h3>How we keep it honest</h3>
          <ul>{guide.honest.map((h) => <li key={h}>{h}</li>)}</ul>
        </section>
        <button className="btn btn--primary" onClick={onClose}>Got it</button>
      </div>
    </Sheet>
  );
}

/** Opens the guide once, the first time someone visits the section on this device. */
export function useFirstVisitGuide(key: string): [boolean, (v: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(key)) {
        const t = setTimeout(() => setOpen(true), 900);
        return () => clearTimeout(t);
      }
    } catch { /* storage blocked: skip the auto-open */ }
  }, [key]);
  const set = (v: boolean) => {
    setOpen(v);
    if (!v) try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
  };
  return [open, set];
}

export const BREATHE_GUIDE: GuideContent = {
  key: "rooted-breathe-guide-seen",
  label: "Guide",
  title: "How Breathe works",
  lede: "Short, guided breathing for the moments you need it, with the evidence behind each technique. Here's everything it offers and where to find it.",
  features: [
    { tab: "Start", title: "Quick picks and Again", to: "breathe", body: "Tap what you need (settle in, too much, sleep, focus, energy) and a pattern starts. After your first session, Again repeats your last one in one tap.", tip: "One minute is enough to feel a difference for many people." },
    { tab: "Breathing", title: "Techniques", to: "breathe", body: "Fourteen guided patterns, from resonance and cyclic sighing to box and 4-7-8. Each says when to use it, how strong the evidence is, and has no-hold options.", tip: "The Strong, Moderate, Weak and Mixed labels tell you how much to trust each claim." },
    { tab: "Pace", title: "Find your pace", to: "pace", body: "Five one-minute rounds at slightly different slow paces. You say how each felt, and your easiest one is saved as your resonance pace.", tip: "It's by feel, not a measurement. It gives you a comfortable place to start." },
    { tab: "Breathing", title: "Your own patterns", to: "breathe", body: "Build your own in, hold, out and rest counts and save them for later.", tip: "Set holds to zero for the gentlest version." },
    { tab: "During", title: "Sound, volume and eyes-closed", to: "breathe", body: "Choose chimes, a voice, a breath tone or silence, plus a background like rain. Guide volume and background volume are separate, and Eyes closed blacks out the screen so you follow by sound and vibration.", tip: "Stop and breathe normally is always on screen." },
    { tab: "Progress", title: "Your results", to: "results", body: "Rate your stress before and after to see which techniques help you most, and keep an 8-week history and a gentle streak that never punishes a missed day.", tip: "Add a daily reminder so it becomes a habit." },
    { tab: "Body", title: "Heart check and breath test", to: "heart", body: "Use your phone camera on your fingertip for a heart-rate reading, or time a gentle breath hold. Nothing is recorded or uploaded.", tip: "Treat both as personal trends, not medical measurements." },
    { tab: "Mind", title: "Grounding and muscle relaxation", to: "ground", body: "A 5-4-3-2-1 grounding exercise and a guided muscle-relaxation routine when breathing alone isn't what you need.", tip: "These work well before sleep." },
    { tab: "Moments", title: "For this moment", to: "moments", body: "Pick what's happening, such as before something big or awake at 3am, and a short session starts straight away.", tip: "Use this when you don't want to choose a technique." },
    { tab: "Learn", title: "Lessons", to: "learnmore", body: "Short lessons on the lungs, the nervous system and what each technique does, with the people who study it, myths and a glossary.", tip: "Each lesson lists its sources." },
    { tab: "Learn", title: "Safety and sources", to: "learnmore", body: "A short safety list and free sources from health services and researchers, in plain words.", tip: "Holds and fast breathing have extra screens for a reason." },
  ],
  honest: [
    "Every technique shows how strong its evidence is, with a source you can open.",
    "Fast breathing and breath holds sit behind a safety check, and every session has a stop button.",
    "Never practice in or near water or while driving. Sit or lie down.",
    "General wellness information, not medical advice. If you're in crisis, call or text 988 in the US.",
  ],
};

export const RITUALS_GUIDE: GuideContent = {
  key: "rooted-rituals-guide-seen",
  label: "Guide",
  title: "How Rituals work",
  lede: "Three small daily rituals, each pairing a drink with a sound session in headphones, timed to your day.",
  features: [
    { tab: "Home", title: "The three rituals", to: "", body: "Revive for the morning, Calm for the afternoon and Unwind before bed. The home screen opens on the one that fits the time of day.", tip: "Swipe or use the arrows to browse them." },
    { tab: "Detail", title: "Make the drink", to: "", body: "Tap any ingredient to see what it's for, what to know about it, how strong the evidence is, and what it pairs with.", tip: "Optional ingredients can be left out." },
    { tab: "Detail", title: "The session", to: "", body: "Binaural beats need stereo headphones, because each ear hears its own tone. The player tests each ear first, then glides the beat over the session and fades out at the end.", tip: "Research on binaural beats is mixed, so think of it as a pleasant daily cue." },
    { tab: "Schedule", title: "Reminders", to: "", body: "Set your wake time and bedtime and the three times work themselves out. Edit any time or turn a reminder off. Reminders also show in your Calendar.", tip: "Use Add to phone calendar for alerts from your phone." },
    { tab: "Track", title: "Check-offs and streak", to: "", body: "Tick the drink when you've had it. The session ticks itself when it finishes. A 7-day grid shows your week, and the streak is forgiving about today.", tip: "Any one drink or session keeps a day alive." },
    { tab: "Learn", title: "Your body clock", to: "/rituals/circadian", body: "A 24-hour clock of cortisol, the afternoon dip, melatonin and sleep stages for your wake time and bedtime.", tip: "These are typical patterns. People vary." },
  ],
  honest: [
    "These statements have not been evaluated by the FDA. Not intended to diagnose, treat, cure, or prevent any disease.",
    "Each ritual lists its cautions: medicine interactions, caffeine, diluting vinegar, valerian and driving, pregnancy and allergies.",
    "Check with a healthcare professional first if you're pregnant, nursing, on medication, or managing a condition.",
    "Not while driving or operating machinery. If you've ever had a seizure, ask a doctor before binaural sessions.",
  ],
};

export const LIGHT_GUIDE: GuideContent = {
  key: "rooted-light-guide-seen",
  label: "Guide",
  title: "How Light works",
  lede: "Light is the main signal your body clock listens to. This section shows where the sun is for you, what each kind of light does, and gives you tools for sleep and for your day.",
  features: [
    { tab: "Sun", title: "Follow the sun", to: "sun", body: "Sunrise, sunset and the best times for daylight where you are.", tip: "Morning outdoor light does the most for your body clock." },
    { tab: "Spectrum", title: "Every colour of light", to: "spectrum", body: "What blue, red, UV and bright white light each do, and how strong the evidence is for each.", tip: "Tap a colour to read what's known and what isn't." },
    { tab: "Sleep", title: "Your sleep and your day", to: "sleep", body: "Your recent sleep against the amount you're aiming for, the usual rise and dip of alertness on your own wake and bed times, and a day-by-day light plan for crossing time zones.", tip: "Sleep hours come from Apple Health or the Quick log. It needs three nights before it says anything." },
    { tab: "Lessons", title: "Lessons with a quick check", to: "lessons", body: "Seven short lessons on the body clock, sleep pressure, a night of sleep, caffeine and alcohol, chronotypes and jet lag. Each ends with two questions.", tip: "Myths and a glossary sit in the same place." },
    { tab: "Tools", title: "Night light and sunrise", to: "tools", body: "A dim, warm screen for the evening and a slow sunrise for waking.", tip: "Keep the night light low and the room dark." },
    { tab: "Day", title: "Bright days, dark nights", to: "day", body: "A simple plan for light across a whole day.", tip: "Bright in the day matters as much as dark at night." },
  ],
  honest: [
    "Every claim shows how strong its evidence is, with a source you can open.",
    "The shape of your day is the usual pattern for a steady schedule, not a measurement of you.",
    "The time zone plan is a general guide from body-clock research. People differ.",
    "Never look at the sun. General wellness information, not medical advice. Sleep problems that last are worth raising with your clinician.",
  ],
};

export const MOVE_GUIDE: GuideContent = {
  key: "rooted-move-guide-seen",
  label: "Guide",
  title: "How Move works",
  lede: "Gentle, guided movement you can follow along with. No equipment, and every move shows an easier option.",
  features: [
    { tab: "Programs", title: "Programs", to: "programs", body: "Multi-day plans that build a habit a few minutes at a time.", tip: "Missing a day never resets you." },
    { tab: "Build", title: "Build a session", to: "build", body: "Choose how long you have, which part of the body needs attention, and whether you want to stand, sit or be on the floor. A session is put together from the guided moves.", tip: "Seated keeps every move in a chair." },
    { tab: "Routines", title: "Routines", to: "routines", body: "Sixteen follow-along routines: walking, stretching, yoga, tai chi and qigong. A figure shows each move and a chime tells you when to switch.", tip: "Open a routine to see which muscles it works." },
    { tab: "Lessons", title: "Lessons with a quick check", to: "lessons", body: "Seven short lessons on how muscles get stronger, what a walk does, sitting, stretching, balance, the brain and how much is enough. Each ends with two questions.", tip: "Myths and a glossary sit in the same place." },
    { tab: "Evidence", title: "What it works and why", to: "works", body: "A muscle map and the research on what gentle movement does.", tip: "The Strong, Moderate, Weak and Mixed labels tell you how much to trust each claim." },
  ],
  honest: [
    "Every claim shows how strong its evidence is, with a source you can open.",
    "If your profile says you need seated options, routines and built sessions are swapped for seated ones.",
    "Stop if anything hurts. Movement should never be painful.",
    "General wellness information, not medical advice. Check with your clinician before starting if you have a heart condition, chest pain, dizziness, a recent injury, or are pregnant.",
  ],
};

export const SPIRIT_GUIDE: GuideContent = {
  key: "rooted-spirit-guide-seen",
  label: "Guide",
  title: "How Spirit works",
  lede: "Stillness, sound, writing and traditions, each labelled honestly for what the research does and doesn't show.",
  features: [
    { tab: "Sound", title: "Sound bath", to: "sound", body: "Tap bowls, chimes and a gong, or let a sound bath play by itself. The sounds are generated on your device, not recordings.", tip: "Headphones or a quiet room help." },
    { tab: "Meditate", title: "Sit in silence", to: "sit", body: "A simple timer with a bell at the start and end.", tip: "Two minutes counts." },
    { tab: "Journal", title: "Guided journal", to: "journal", body: "A new prompt each day and room to write. Everything you've written is kept for you to search and reread, month by month.", tip: "It stays on this device unless you turn on backup in Your data." },
    { tab: "Gratitude", title: "Three good things", to: "gratitude", body: "Write three good things from today and, if you like, why each happened.", tip: "A few lines is enough." },
    { tab: "Lessons", title: "Lessons with a quick check", to: "lessons", body: "Short lessons on meditation, gratitude, writing, awe, kindness, habits and how to read a mind-body study. Each ends with two questions.", tip: "Myths and a glossary sit in the same place." },
    { tab: "Traditions", title: "Traditions", to: "traditions", body: "Practices from around the world, described with respect and without overclaiming.", tip: "Each one says what studies have and haven't measured." },
  ],
  honest: [
    "Evidence in this area is often weaker than for breathing or movement, and the labels say so.",
    "Some people find meditation unsettling. It's fine to stop, open your eyes, or try something else.",
    "What you write is private to this device unless you choose to back it up.",
    "General wellness information, not medical advice. If you're in crisis, call or text 988 in the US.",
  ],
};

/** A "How this works" link plus the guide itself, opened once on a first visit. */
export function GuideLink({ guide }: { guide: GuideContent }) {
  const [open, setOpen] = useFirstVisitGuide(guide.key);
  return (
    <>
      <button className="sg-link" onClick={() => setOpen(true)}><Icon name="info" size={15} /> {guide.title}</button>
      <SectionGuide guide={guide} open={open} onClose={() => setOpen(false)} onGo={(to) => setTimeout(() => document.getElementById(to)?.scrollIntoView({ behavior: "smooth", block: "start" }), 400)} />
    </>
  );
}
