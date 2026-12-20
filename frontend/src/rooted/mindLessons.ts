import type { Source } from "./pantryContent";
import type { GlossaryTerm, Lesson, Myth } from "./breatheLessons/types";
import type { LearnData } from "./BreatheLearnHub";

/**
 * Your mind: how the brain learns from reward and from threat, why context matters, and how the way you talk to
 * yourself changes the response. Rules: every claim sourced, animal findings labelled, no treatment claims, and
 * trauma is never framed as a choice or a weakness.
 */

const SCHULTZ: Source = { text: "Schultz W, Dayan P, Montague PR. A neural substrate of prediction and reward. Science, 1997", url: "https://doi.org/10.1126/science.275.5306.1593" };
const BERRIDGE: Source = { text: "Berridge KC, Robinson TE. Liking, wanting, and the incentive-sensitization theory of addiction. American Psychologist, 2016", url: "https://doi.org/10.1037/amp0000059" };
const BOUTON: Source = { text: "Bouton ME. Context and behavioral processes in extinction. Learning & Memory, 2004", url: "https://doi.org/10.1101/lm.78804" };
const MAREN: Source = { text: "Maren S, Phan KL, Liberzon I. The contextual brain: implications for fear conditioning, extinction and psychopathology. Nature Reviews Neuroscience, 2013", url: "https://doi.org/10.1038/nrn3492" };
const OCHSNER: Source = { text: "Ochsner KN et al. Rethinking feelings: an fMRI study of the cognitive regulation of emotion. Journal of Cognitive Neuroscience, 2002", url: "https://doi.org/10.1162/089892902760807212" };
const BUHLE: Source = { text: "Buhle JT et al. Cognitive reappraisal of emotion: a meta-analysis of human neuroimaging studies. Cerebral Cortex, 2014", url: "https://doi.org/10.1093/cercor/bht154" };
const GROSS: Source = { text: "Gross JJ. Emotion regulation: affective, cognitive, and social consequences. Psychophysiology, 2002", url: "https://doi.org/10.1017/S0048577201393198" };
const KROSS: Source = { text: "Kross E et al. Self-talk as a regulatory mechanism: how you do it matters. Journal of Personality and Social Psychology, 2014", url: "https://doi.org/10.1037/a0035173" };
const LIEBERMAN: Source = { text: "Lieberman MD et al. Putting feelings into words: affect labeling disrupts amygdala activity in response to affective stimuli. Psychological Science, 2007", url: "https://doi.org/10.1111/j.1467-9280.2007.01916.x" };
const JAMIESON: Source = { text: "Jamieson JP, Nock MK, Mendes WB. Mind over matter: reappraising arousal improves cardiovascular and cognitive responses to stress. Journal of Experimental Psychology: General, 2012", url: "https://doi.org/10.1037/a0025719" };
const NIMH: Source = { text: "National Institute of Mental Health: Post-traumatic stress disorder", url: "https://www.nimh.nih.gov/health/topics/post-traumatic-stress-disorder-ptsd" };
const VA: Source = { text: "US Department of Veterans Affairs, National Center for PTSD: PTSD treatment basics", url: "https://www.ptsd.va.gov/understand_tx/tx_basics.asp" };

export const MIND_LESSONS: Lesson[] = [
  {
    id: "mind-prediction", title: "Your brain is a prediction machine", tagline: "Why dopamine is a teaching signal, and what that means for habits.",
    minutes: 5, hue: 265, level: "Start here", evidence: "Strong",
    blocks: [
      { type: "p", text: "Dopamine is often called the pleasure chemical. The research tells a more useful story. Dopamine cells respond most to surprise: when something turns out better than your brain expected, they fire more. When it turns out worse, they fire less." },
      { type: "h", text: "The prediction error" },
      { type: "p", text: "In the 1990s, recordings from dopamine cells in monkeys showed a pattern. An unexpected reward caused a burst. Once a cue reliably predicted the reward, the burst moved to the cue, and the reward itself caused little response. If the predicted reward never came, activity dipped below normal." },
      { type: "fact", stat: "1997", label: "The year Schultz, Dayan and Montague described dopamine as a signal for the gap between what was expected and what happened" },
      { type: "p", text: "Scientists call that gap a reward prediction error. It works like a teacher marking homework: better than expected, do that again; worse than expected, update the plan." },
      { type: "h", text: "What this means day to day" },
      { type: "list", items: [
        "Cues matter. A sound, a place or a time of day that predicted a reward before can pull at you before you have decided anything.",
        "The same reward feels smaller once it is fully expected. That is learning, not a flaw in you.",
        "Small, surprising wins teach the brain quickly. A new routine sticks better when it pays off early.",
      ] },
      { type: "callout", tone: "key", text: "Dopamine mostly teaches your brain what to expect and what to go after. It is closer to a learning signal than to pleasure itself." },
      { type: "callout", tone: "care", text: "The clearest recordings come from animals. Brain imaging in people fits the same picture, but imaging measures blood flow, not dopamine directly." },
    ],
    tryIt: { label: "Try the reframe tool", to: "#reframe" },
    sources: [SCHULTZ, BERRIDGE],
  },
  {
    id: "mind-wanting", title: "Wanting is not the same as liking", tagline: "Why a craving can grow even when the thing itself stops feeling good.",
    minutes: 5, hue: 20, level: "Go deeper", evidence: "Moderate",
    blocks: [
      { type: "p", text: "The brain runs two related systems. One produces wanting: the pull toward something. The other produces liking: the enjoyment when you have it. They usually travel together, which is why we rarely notice they are separate." },
      { type: "h", text: "Two systems, two jobs" },
      { type: "p", text: "Kent Berridge and Terry Robinson showed that dopamine drives wanting much more than liking. In animal studies, changing dopamine changed how hard an animal worked for a reward, without changing how much it seemed to enjoy it." },
      { type: "p", text: "With repeated strong rewards, the wanting system can become more sensitive to cues while the enjoyment stays flat or fades. They call this incentive sensitization. It is one leading explanation for why cravings can outlast pleasure." },
      { type: "fact", stat: "2 systems", label: "Wanting (the pull, driven largely by dopamine) and liking (the enjoyment, which relies on other brain chemistry)" },
      { type: "h", text: "Why it helps to know" },
      { type: "list", items: [
        "A strong urge is information about a cue your brain learned. It is not proof that the thing will feel good, and it is not a verdict on your character.",
        "Urges rise and fall like a wave, often within minutes, if you don't act on them.",
        "Changing what is around you (where the phone sits, what is in the cupboard) removes cues before willpower is needed.",
      ] },
      { type: "callout", tone: "try", text: "Next time an urge shows up, name it out loud: \"That's wanting, not liking.\" Then ask what the cue was." },
      { type: "callout", tone: "care", text: "This theory was built mainly from animal work and addiction research. If substance use or a compulsive habit is hurting your life, that is a health matter, and support works better than going it alone." },
    ],
    tryIt: { label: "Try the reframe tool", to: "#reframe" },
    sources: [BERRIDGE, SCHULTZ],
  },
  {
    id: "mind-threat", title: "How the brain learns danger", tagline: "What trauma does to the alarm system, and why it is protection, not weakness.",
    minutes: 6, hue: 350, level: "Start here", evidence: "Moderate",
    blocks: [
      { type: "p", text: "Your brain's first job is keeping you alive. When something frightening or overwhelming happens, it learns fast and it learns deeply, so that next time you react before you have time to think." },
      { type: "h", text: "Three parts that work together" },
      { type: "list", items: [
        "The amygdala spots possible threat and sets off the body's alarm: a racing heart, tight muscles, sharpened attention.",
        "The hippocampus records where and when things happened. It gives memories their setting.",
        "The prefrontal cortex, behind the forehead, weighs things up and can quieten the alarm when the setting is safe.",
      ] },
      { type: "fact", stat: "3 regions", label: "Amygdala, hippocampus and prefrontal cortex form the circuit most studied in fear learning" },
      { type: "h", text: "What changes after trauma" },
      { type: "p", text: "After trauma, the alarm can stay easy to trigger. A sound, a smell or a tone of voice that resembles the original danger can set it off, even somewhere safe. Research suggests one reason: the brain has trouble using the setting to tell then from now." },
      { type: "p", text: "That is why a reaction can feel as if it comes from nowhere and is out of proportion to what is in front of you. The alarm is responding to an old pattern, not to the present moment." },
      { type: "callout", tone: "key", text: "A trauma response is your brain doing its protective job too well. It is not a weakness, a choice or a character flaw." },
      { type: "callout", tone: "care", text: "Most people who go through trauma recover with time and support. If reactions last more than a month, or get in the way of daily life, effective help exists. Talk to a clinician. This lesson can't diagnose anything." },
    ],
    tryIt: { label: "Open Support", to: "/support" },
    sources: [MAREN, NIMH, VA],
  },
  {
    id: "mind-context", title: "Context is the switch", tagline: "Why the same trigger can feel different depending on where, when and with whom.",
    minutes: 6, hue: 190, level: "Go deeper", evidence: "Strong",
    blocks: [
      { type: "p", text: "A lion behind glass at the zoo and a lion on your street are the same animal. Your brain reacts very differently because of context: everything around the event that tells you what it means." },
      { type: "h", text: "Old learning is not erased" },
      { type: "p", text: "When a feared thing stops being followed by harm, the fear fades. Scientists call this extinction. For decades it looked like forgetting. Mark Bouton's work showed otherwise: the brain keeps the old memory and adds a new one that says \"here, this is safe.\"" },
      { type: "fact", stat: "New learning", label: "Extinction adds a second, safer memory on top of the first. It does not delete the original." },
      { type: "p", text: "That newer memory is tied to the context where it was learned. Change the place, the time or even your inner state, and the old response can return. This is called renewal, and it has been shown many times in animals and in people." },
      { type: "h", text: "How to use this" },
      { type: "list", items: [
        "A setback in a new place is expected. It doesn't mean the progress was fake.",
        "Practise the new response in more than one setting: at home, at work, when tired, when rested.",
        "You can change context on purpose. Lighting, sound, posture, who is with you and what you tell yourself all count as context to your brain.",
        "Your own words are part of the context. \"I am in danger\" and \"my body is reacting to a memory\" set up two different responses to the same sensation.",
      ] },
      { type: "callout", tone: "key", text: "You often can't choose the trigger. You have more say than you think over the context your brain reads it in." },
      { type: "callout", tone: "care", text: "Facing feared situations on purpose is a therapy technique. For trauma, do it with a trained clinician, not alone." },
    ],
    tryIt: { label: "Try the reframe tool", to: "#reframe" },
    sources: [BOUTON, MAREN],
  },
  {
    id: "mind-reappraisal", title: "Change the story, change the response", tagline: "What happens in the brain when you look at the same event another way.",
    minutes: 6, hue: 150, level: "Start here", evidence: "Strong",
    blocks: [
      { type: "p", text: "Between an event and your reaction sits an interpretation: the meaning your mind gives it. Reappraisal means deliberately finding another accurate way to see the same facts." },
      { type: "h", text: "What brain scans show" },
      { type: "p", text: "In a 2002 study, people looked at upsetting images and were asked to rethink what they were seeing. Their distress fell. Activity rose in prefrontal areas involved in thinking and control, and fell in the amygdala." },
      { type: "fact", stat: "48 studies", label: "A 2014 meta-analysis of brain-imaging studies found the same pattern: reappraisal engages control regions and lowers amygdala activity" },
      { type: "h", text: "Rethinking beats holding it in" },
      { type: "p", text: "James Gross compared two strategies. Suppression, hiding what you feel, left the feeling in place, kept the body stirred up and made memory worse. Reappraisal lowered the feeling itself without those costs." },
      { type: "p", text: "Even the stress response can be re-read. In one experiment, people told that a pounding heart helps performance had a healthier cardiovascular response to a stressful task than people told nothing." },
      { type: "h", text: "Three questions that work" },
      { type: "list", items: [
        "What are the bare facts, without my interpretation?",
        "What is another explanation that also fits those facts?",
        "What would I say to a friend who told me this story?",
      ] },
      { type: "callout", tone: "key", text: "Reappraisal is not positive thinking. The new view has to be true. You are looking for a more complete reading, not a prettier one." },
      { type: "callout", tone: "care", text: "It works best for everyday stress and upsets. When a situation is truly harmful, the right move is to change the situation or get help, not to rethink it." },
    ],
    tryIt: { label: "Try the reframe tool", to: "#reframe" },
    sources: [OCHSNER, BUHLE, GROSS, JAMIESON],
  },
  {
    id: "mind-selftalk", title: "How you talk to yourself matters", tagline: "Naming a feeling, and using your own name, both turn the volume down.",
    minutes: 5, hue: 45, level: "Start here", evidence: "Moderate",
    blocks: [
      { type: "p", text: "Everyone has an inner voice. Research suggests two small changes in how you use it can change how strongly you react." },
      { type: "h", text: "Name it" },
      { type: "p", text: "In a brain-imaging study, people who put a word to an emotional face (\"angry\", \"afraid\") showed less amygdala activity than people who did not label it. Putting a feeling into words seems to engage the same control regions as reappraisal." },
      { type: "h", text: "Step back by using your name" },
      { type: "p", text: "Ethan Kross and colleagues asked people to reflect on stressful events either as \"I\" or using their own name and \"you\". The second group felt less distress, performed better under pressure and went over the event less afterwards." },
      { type: "fact", stat: "7 studies", label: "In Kross and colleagues' 2014 paper, talking to yourself by name helped people handle social stress" },
      { type: "p", text: "The likely reason: using your name gives you the distance you naturally have when advising a friend. We are usually wiser about other people's problems than our own." },
      { type: "h", text: "Try it" },
      { type: "list", items: [
        "\"I feel anxious\" becomes \"I notice anxiety\" (name it).",
        "\"Why am I like this?\" becomes \"Sam, what do you need right now?\" (use your name).",
        "\"This always happens\" becomes \"This happened today. What is the next small step?\"",
      ] },
      { type: "callout", tone: "key", text: "You don't have to believe every thought you have. You can answer it." },
      { type: "callout", tone: "care", text: "These were mostly short lab studies with healthy adults. They are useful everyday tools, not a replacement for care when things are heavy." },
    ],
    tryIt: { label: "Try the reframe tool", to: "#reframe" },
    sources: [KROSS, LIEBERMAN],
  },
  {
    id: "mind-limits", title: "What this can and can't do", tagline: "Where self-help ends, what real treatment looks like, and when to reach out.",
    minutes: 4, hue: 215, level: "Start here", evidence: "Strong",
    blocks: [
      { type: "p", text: "Understanding your brain gives you real influence over everyday stress, habits and reactions. It is also important to be honest about the limits." },
      { type: "h", text: "What you can influence" },
      { type: "list", items: [
        "The cues around you, and so the urges they set off.",
        "The meaning you give an event, and so the strength of your reaction to it.",
        "The words you use with yourself.",
        "The settings in which you practise a new response.",
      ] },
      { type: "h", text: "What takes more than a technique" },
      { type: "p", text: "Trauma is not a thinking error, and nobody reasons their way out of it alone. The treatments with the strongest evidence are trauma-focused talking therapies, delivered by a trained clinician over weeks. Some people are also helped by medication." },
      { type: "fact", stat: "Help works", label: "NIMH and the VA's National Center for PTSD both describe trauma-focused psychotherapy as an effective treatment" },
      { type: "h", text: "Reach out if" },
      { type: "list", items: [
        "Reactions have lasted more than a month or are getting worse.",
        "You avoid places, people or memories so much that life is shrinking.",
        "Sleep, work or relationships are suffering.",
        "You have thoughts of harming yourself. In the US, call or text 988 any time.",
      ] },
      { type: "callout", tone: "key", text: "Asking for help is using your brain well. It is the same skill these lessons teach: reading the situation accurately and choosing the next step." },
    ],
    tryIt: { label: "Open Support", to: "/support" },
    sources: [NIMH, VA],
  },
];

export const MIND_MYTHS: Myth[] = [
  { myth: "Dopamine is the pleasure chemical.", truth: "Dopamine mainly signals surprise and drives wanting. Enjoyment relies largely on other brain systems.", evidence: "Strong", source: BERRIDGE },
  { myth: "Once a fear fades, it is gone for good.", truth: "The original memory remains and a newer, safer one sits on top. A change of setting can bring the old response back, which is normal and expected.", evidence: "Strong", source: BOUTON },
  { myth: "Trauma reactions mean you are weak or broken.", truth: "They are a protective alarm that learned its lesson too well. Recovery is common, and effective treatments exist.", evidence: "Strong", source: NIMH },
  { myth: "Reframing is just pretending everything is fine.", truth: "Reappraisal means finding another accurate reading of the same facts. Hiding feelings (suppression) is a different strategy with worse results.", evidence: "Strong", source: GROSS },
  { myth: "Talking to yourself is a bad sign.", truth: "Inner speech is normal. Naming feelings and addressing yourself by name are both linked with steadier reactions in studies.", evidence: "Moderate", source: KROSS },
  { myth: "A pounding heart under pressure means something is wrong.", truth: "It is the body getting ready. In one experiment, people taught to read it that way had a healthier stress response.", evidence: "Moderate", source: JAMIESON },
];

export const MIND_GLOSSARY: GlossaryTerm[] = [
  { term: "Amygdala", plain: "A small region deep in the brain that detects possible threat and sets off the body's alarm." },
  { term: "Hippocampus", plain: "A region that records where and when things happened, giving memories their setting." },
  { term: "Prefrontal cortex", plain: "The front of the brain, involved in weighing things up, planning and quietening the alarm." },
  { term: "Dopamine", plain: "A brain chemical that signals surprise about rewards and drives the pull toward them." },
  { term: "Reward prediction error", plain: "The gap between what you expected and what you got. It is how the brain updates its expectations." },
  { term: "Incentive sensitization", plain: "The theory that repeated strong rewards make cues trigger more wanting, even without more enjoyment." },
  { term: "Extinction", plain: "A fear fading because the feared thing stops being followed by harm. It is new learning, not erasing." },
  { term: "Renewal", plain: "An old response returning when the setting changes from the one where the new learning happened." },
  { term: "Context", plain: "Everything around an event that tells the brain what it means: place, time, people, your inner state, your own words." },
  { term: "Reappraisal", plain: "Deliberately finding another accurate way to interpret the same facts." },
  { term: "Suppression", plain: "Hiding what you feel. It tends to leave the feeling in place and keep the body stirred up." },
  { term: "Affect labeling", plain: "Putting a feeling into words, which is linked with a quieter alarm response." },
  { term: "Distanced self-talk", plain: "Speaking to yourself by name or as \"you\", as if advising a friend." },
];

export const MIND_DATA: LearnData = { lessons: MIND_LESSONS, experts: [], societies: [], myths: MIND_MYTHS, glossary: MIND_GLOSSARY };
