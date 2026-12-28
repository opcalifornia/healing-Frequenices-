import type { Strength } from "../learn/brainContent";
import type { Source } from "./pantryContent";
import type { PoseName } from "./poses";

export interface Move {
  name: string;
  secs: number;
  cue: string;
  /** Easier option for anyone who needs it. */
  easier?: string;
  a: PoseName;
  b?: PoseName;
  /** Seconds for one a→b→a cycle. */
  period?: number;
  /** Repeat on the other side, mirrored. */
  sides?: boolean;
}

export interface Routine {
  id: string;
  name: string;
  minutes: number;
  when: string;
  kind: "walk" | "stretch" | "strength" | "yoga" | "taichi" | "qigong";
  hue: number;
  moves: Move[];
  /** Walk only: lengths to choose from. */
  options?: number[];
  next?: "relax" | "sleep" | "focus" | "energize" | "meditate";
}

export const KIND_LABEL: Record<Routine["kind"], string> = { walk: "Walking", stretch: "Stretching", strength: "Strength", yoga: "Yoga", taichi: "Tai chi", qigong: "Qigong" };

export const ROUTINES: Routine[] = [
  {
    id: "walk", name: "After-meal walk", minutes: 10, kind: "walk", hue: 140, options: [2, 5, 10, 20],
    when: "After your biggest meal. Even two minutes blunts the blood sugar spike.",
    moves: [{ name: "Easy walk", secs: 600, cue: "An easy pace where you could still chat. Swing your arms. Look up and around.", a: "walkA", b: "walkB", period: 1.1 }],
  },
  {
    id: "wake", name: "Morning wake-up", minutes: 5, kind: "stretch", hue: 40, next: "energize",
    when: "Right after you get up, ideally near a window.",
    moves: [
      { name: "Reach for the sky", secs: 30, cue: "Breathe in as you reach up, out as you lower. Grow tall.", a: "stand", b: "reachTall", period: 5 },
      { name: "Neck tilts", secs: 40, cue: "Ear toward shoulder, slowly side to side. Keep your shoulders relaxed.", a: "neckTilt", b: "neckTiltR", period: 6 },
      { name: "Shoulder shrugs", secs: 30, cue: "Lift your shoulders to your ears, then let them drop.", a: "stand", b: "shrug", period: 3 },
      { name: "Side bend", secs: 40, cue: "Arms up, lean gently to one side. Breathe into your ribs.", a: "reach", b: "sideBend", period: 6, sides: true },
      { name: "Hip circles", secs: 40, cue: "Hands on hips, draw slow circles.", a: "hipLeft", b: "hipRight", period: 4 },
      { name: "Soft forward fold", secs: 40, cue: "Bend your knees as much as you like and let your head hang heavy.", easier: "Rest your hands on your thighs instead.", a: "halfLift", b: "fold", period: 7 },
      { name: "Calf raises", secs: 40, cue: "Rise onto your toes, lower slowly. Hold a wall for balance.", a: "stand", b: "calfUp", period: 2.5 },
    ],
  },
  {
    id: "desk", name: "Desk reset", minutes: 3, kind: "stretch", hue: 210, next: "focus",
    when: "Every hour or two of sitting. No need to stand up.",
    moves: [
      { name: "Seated reach", secs: 25, cue: "Interlace your fingers and press your palms to the ceiling.", a: "seated", b: "seatedReach", period: 5 },
      { name: "Chest opener", secs: 30, cue: "Hands behind you, squeeze your shoulder blades and lift your chest.", a: "seated", b: "chestOpen", period: 5 },
      { name: "Seated twist", secs: 40, cue: "Turn from your belly, not your neck. Hold the chair back.", a: "seated", b: "seatedTwist", period: 7, sides: true },
      { name: "Wrist stretch", secs: 30, cue: "Arm out, gently draw your fingers back, then down.", a: "wristStretch", b: "wristStretch2", period: 5 },
      { name: "Neck tilts", secs: 30, cue: "Slow, gentle, no rolling all the way back.", a: "neckTilt", b: "neckTiltR", period: 6 },
      { name: "Stand and shake out", secs: 25, cue: "Stand up, shake your hands and legs loose, take a big breath.", a: "stand", b: "reach", period: 3 },
    ],
  },
  {
    id: "yoga", name: "Gentle yoga flow", minutes: 10, kind: "yoga", hue: 280, next: "relax",
    when: "Morning or evening, on a mat or carpet. Beginner friendly.",
    moves: [
      { name: "Mountain breath", secs: 40, cue: "Stand tall. Breathe in, arms rise. Breathe out, arms lower.", a: "stand", b: "reach", period: 8 },
      { name: "Half lift and fold", secs: 50, cue: "Fold forward, then lift halfway with a long back. Knees soft.", easier: "Hands on your shins or a chair.", a: "fold", b: "halfLift", period: 8 },
      { name: "Cat and cow", secs: 60, cue: "On hands and knees. Breathe in, belly drops, look up. Breathe out, round your back.", a: "cow", b: "cat", period: 7 },
      { name: "Child's pose", secs: 45, cue: "Knees wide, hips back toward heels, arms long. Just breathe.", easier: "Put a pillow under your hips or chest.", a: "child" },
      { name: "Downward dog", secs: 45, cue: "Hips up and back. Bend your knees as much as you need. Pedal your feet.", easier: "Do it with hands on a wall or table.", a: "dog", b: "child", period: 10 },
      { name: "Low lunge", secs: 50, cue: "Back knee down, front knee over ankle. Lift your arms if it feels good.", easier: "Keep hands on your front thigh.", a: "lunge", b: "lungeReach", period: 8, sides: true },
      { name: "Bridge", secs: 50, cue: "On your back, feet flat. Lift your hips on the breath in, lower on the breath out.", a: "bridgeDown", b: "bridge", period: 6 },
      { name: "Knees side to side", secs: 50, cue: "Knees bent, let them fall gently side to side. Shoulders stay down.", a: "kneesLeft", b: "kneesRight", period: 8 },
      { name: "Rest", secs: 90, cue: "Lie still. Let the floor hold you. Notice your breath.", a: "lying" },
    ],
  },
  {
    id: "bedtime", name: "Bedtime stretch", minutes: 6, kind: "stretch", hue: 255, next: "sleep",
    when: "In bed or on the floor, with the lights low.",
    moves: [
      { name: "Butterfly", secs: 50, cue: "Soles of your feet together, knees wide. Fold forward a little if it feels good.", a: "butterfly", b: "butterflyFold", period: 8 },
      { name: "Child's pose", secs: 50, cue: "Forehead down, arms long or by your sides. Slow breaths into your back.", a: "child" },
      { name: "Figure four", secs: 50, cue: "On your back, ankle over the opposite knee. Draw the legs in gently.", a: "figure4", b: "figure4Deep", period: 8, sides: true },
      { name: "Knees side to side", secs: 50, cue: "Let your knees fall slowly to each side.", a: "kneesLeft", b: "kneesRight", period: 10 },
      { name: "Legs up the wall", secs: 90, cue: "Legs up a wall or headboard, arms out. Breathe out longer than in.", easier: "Rest your calves on a chair or pillows instead.", a: "legsUp" },
    ],
  },
  {
    id: "taichi", name: "Tai chi basics", minutes: 6, kind: "taichi", hue: 175, next: "meditate",
    when: "Standing, any time. Slow and smooth is the whole point.",
    moves: [
      { name: "Standing stillness", secs: 45, cue: "Feet hip-width, knees soft, as if sitting on a high stool. Let your breath settle.", a: "soft" },
      { name: "Weight shifting", secs: 60, cue: "Slowly shift your weight from one foot to the other, like water poured between cups.", easier: "Hold a chair back with one hand.", a: "shiftLeft", b: "shiftRight", period: 8 },
      { name: "Cloud hands", secs: 90, cue: "One hand floats at face height, the other at your belly. Turn your waist and let them trade places.", a: "cloudL", b: "cloudR", period: 8 },
      { name: "Push and gather", secs: 60, cue: "Breathe out, push your palms gently forward. Breathe in, draw them back toward your chest.", a: "gather", b: "pushOut", period: 8 },
      { name: "Closing", secs: 45, cue: "Hands rest over your belly. Stand quietly and notice how you feel.", a: "soft" },
    ],
  },
  {
    id: "brocades", name: "Qigong: Eight Brocades, part one", minutes: 6, kind: "qigong", hue: 15, next: "energize",
    when: "Morning energy without strain. The first four movements of Ba Duan Jin.",
    moves: [
      { name: "Hold up the heavens", secs: 80, cue: "Interlace your fingers, palms up, and press to the sky as you breathe in. Lower as you breathe out.", a: "heavensDown", b: "heavens", period: 8 },
      { name: "Draw the bow", secs: 90, cue: "Sink into a wide stance. Push one hand out, pull the other back like drawing a bow. Look past your front hand.", easier: "Use a narrower stance.", a: "horse", b: "bowLeft", period: 8, sides: true },
      { name: "Separate heaven and earth", secs: 80, cue: "One palm presses up while the other presses down. Switch slowly with each breath.", a: "splitUp", b: "splitUpR", period: 8 },
      { name: "Wise owl looks back", secs: 70, cue: "Turn your head slowly to look over one shoulder, then the other. Keep your chest still.", a: "owlL", b: "owlR", period: 8 },
    ],
  },
  // Added set. These reuse existing poses only. Background reading for the copy:
  // stretching and seated exercise: https://www.nhs.uk/live-well/exercise/strength-and-flexibility-exercises/sitting-exercises/
  // balance exercise: https://www.nhs.uk/live-well/exercise/strength-and-flexibility-exercises/balance-exercises/
  // yoga, tai chi, qigong: https://www.nccih.nih.gov/health/yoga-what-you-need-to-know,
  // https://www.nccih.nih.gov/health/tai-chi-what-you-need-to-know, https://www.nccih.nih.gov/health/qigong-what-you-need-to-know
  {
    id: "rise", name: "Bedside wake-up", minutes: 5, kind: "stretch", hue: 30, next: "energize",
    when: "Before you leave the bedroom. It starts sitting on the edge of the bed.",
    moves: [
      { name: "Sit tall and breathe", secs: 30, cue: "Sit on the edge of the bed, feet flat. Take three slow breaths.", a: "seated" },
      { name: "Seated reach", secs: 30, cue: "Interlace your fingers and press your palms up. Lower as you breathe out.", a: "seated", b: "seatedReach", period: 5 },
      { name: "Chest opener", secs: 30, cue: "Hands behind you on the bed. Lift your chest and let your shoulders roll back.", a: "seated", b: "chestOpen", period: 5 },
      { name: "Seated twist", secs: 40, cue: "Turn from your belly, not your neck. Go only as far as feels easy.", a: "seated", b: "seatedTwist", period: 7, sides: true },
      { name: "Stand up slowly", secs: 30, cue: "Stand, pause, then sit back down. Take your time on the first one.", easier: "Stay seated and press your feet into the floor instead.", a: "seated", b: "stand", period: 6 },
      { name: "Hold up the sky", secs: 40, cue: "Breathe in and press your palms up. Breathe out and let them float down.", a: "heavensDown", b: "heavens", period: 8 },
      { name: "Side bend", secs: 40, cue: "Arms up, lean gently to one side. Breathe into your ribs.", easier: "Keep one hand on your hip.", a: "reach", b: "sideBend", period: 6, sides: true },
      { name: "Calf raises", secs: 30, cue: "Rise onto your toes, lower slowly. Hold the wall or a dresser.", a: "stand", b: "calfUp", period: 2.5 },
      { name: "Shrug and drop", secs: 30, cue: "Lift your shoulders to your ears, then let them fall. You're up.", a: "stand", b: "shrug", period: 3 },
    ],
  },
  {
    id: "neck", name: "Neck and shoulders reset", minutes: 4, kind: "stretch", hue: 200, next: "relax",
    when: "When your shoulders have crept up toward your ears. Standing, or sitting tall in a chair.",
    moves: [
      { name: "Shoulder shrugs", secs: 30, cue: "Lift your shoulders up, hold for a breath, then let them drop.", a: "stand", b: "shrug", period: 4 },
      { name: "Neck tilts", secs: 40, cue: "Ear toward shoulder, slowly side to side. No rolling your head back.", a: "neckTilt", b: "neckTiltR", period: 7 },
      { name: "Look over each shoulder", secs: 40, cue: "Turn your head slowly one way, then the other. Keep your chest facing forward.", a: "owlL", b: "owlR", period: 8 },
      { name: "Reach up", secs: 30, cue: "Breathe in and reach both arms up. Breathe out and lower them.", easier: "Reach only to shoulder height.", a: "stand", b: "reach", period: 6 },
      { name: "Push and gather", secs: 40, cue: "Round your upper back as you push your palms forward. Squeeze your shoulder blades as you draw them back.", a: "gather", b: "pushOut", period: 6 },
      { name: "Side bend", secs: 40, cue: "Arms up, lean gently to one side. Feel the stretch from hip to armpit.", easier: "Keep the lower hand on your hip.", a: "reach", b: "sideBend", period: 6, sides: true },
      { name: "Let them hang", secs: 20, cue: "Arms loose by your sides. Notice where your shoulders sit now.", a: "stand" },
    ],
  },
  {
    id: "hips", name: "Hips and lower back", minutes: 6, kind: "stretch", hue: 320, next: "relax",
    when: "On a mat or carpet, after a long day of sitting. Go slowly and skip anything that hurts.",
    moves: [
      { name: "Cat and cow", secs: 60, cue: "On hands and knees. Breathe in, belly drops. Breathe out, round your back.", easier: "Put a folded towel under your knees.", a: "cow", b: "cat", period: 7 },
      { name: "Child's pose", secs: 45, cue: "Knees wide, hips back toward your heels, arms long. Breathe into your lower back.", easier: "Put a pillow under your hips or chest.", a: "child" },
      { name: "Low lunge", secs: 60, cue: "Back knee down, front knee over ankle. Let your hips sink a little with each breath out.", easier: "Keep your hands on your front thigh.", a: "lunge", b: "lungeReach", period: 8, sides: true },
      { name: "Figure four", secs: 60, cue: "On your back, ankle over the opposite knee. Draw the legs in gently.", easier: "Keep the bottom foot on the floor.", a: "figure4", b: "figure4Deep", period: 8, sides: true },
      { name: "Bridge", secs: 45, cue: "Feet flat, knees bent. Lift your hips on the breath in, lower on the breath out.", a: "bridgeDown", b: "bridge", period: 6 },
      { name: "Knees side to side", secs: 50, cue: "Let your knees fall gently to one side, then the other. Shoulders stay down.", a: "kneesLeft", b: "kneesRight", period: 8 },
      { name: "Rest", secs: 40, cue: "Lie still. Let your lower back settle into the floor.", a: "lying" },
    ],
  },
  {
    id: "unwind", name: "Lying-down unwind", minutes: 6, kind: "stretch", hue: 240, next: "sleep",
    when: "In bed, flat on your back, with the lights low. Nothing to get up for afterwards.",
    moves: [
      { name: "Settle", secs: 40, cue: "Lie on your back. Let your jaw, shoulders and hands go soft.", a: "lying" },
      { name: "Knees side to side", secs: 60, cue: "Knees bent. Let them fall slowly to each side.", a: "kneesLeft", b: "kneesRight", period: 10 },
      { name: "Figure four", secs: 60, cue: "Ankle over the opposite knee. Draw the legs in a little and breathe.", easier: "Keep the bottom foot on the bed.", a: "figure4", b: "figure4Deep", period: 9, sides: true },
      { name: "Slow bridge", secs: 40, cue: "Lift your hips slowly, then lower one bone at a time.", easier: "Skip the lift and just press your feet down.", a: "bridgeDown", b: "bridge", period: 8 },
      { name: "Legs up", secs: 80, cue: "Legs up the headboard or wall, arms out. Breathe out longer than in.", easier: "Rest your calves on pillows instead.", a: "legsUp" },
      { name: "Rest", secs: 80, cue: "Legs down. Stay still and let your breath slow on its own.", a: "lying" },
    ],
  },
  {
    id: "flooryoga", name: "Soft floor yoga", minutes: 9, kind: "yoga", hue: 300, next: "relax",
    when: "Evening, on a mat or carpet. Nothing standing and nothing fast.",
    moves: [
      { name: "Child's pose", secs: 50, cue: "Knees wide, forehead down, arms long. Arrive here first.", easier: "Put a pillow under your hips or chest.", a: "child" },
      { name: "Cat and cow", secs: 60, cue: "On hands and knees. Breathe in, belly drops. Breathe out, round your back.", easier: "Put a folded towel under your knees.", a: "cow", b: "cat", period: 8 },
      { name: "Low lunge", secs: 50, cue: "Back knee down, front knee over ankle. Lift your arms if it feels good.", easier: "Keep your hands on your front thigh.", a: "lunge", b: "lungeReach", period: 8, sides: true },
      { name: "Butterfly", secs: 50, cue: "Sit with the soles of your feet together, knees wide. Fold forward a little.", easier: "Sit on a cushion.", a: "butterfly", b: "butterflyFold", period: 8 },
      { name: "Bridge", secs: 50, cue: "On your back, feet flat. Lift your hips on the breath in, lower on the breath out.", a: "bridgeDown", b: "bridge", period: 7 },
      { name: "Figure four", secs: 60, cue: "Ankle over the opposite knee. Draw the legs in gently.", easier: "Keep the bottom foot on the floor.", a: "figure4", b: "figure4Deep", period: 8, sides: true },
      { name: "Knees side to side", secs: 50, cue: "Let your knees fall slowly to each side. Shoulders stay down.", a: "kneesLeft", b: "kneesRight", period: 9 },
      { name: "Legs up the wall", secs: 60, cue: "Legs up a wall, arms out. Let your belly rise and fall.", easier: "Rest your calves on a chair instead.", a: "legsUp" },
      { name: "Rest", secs: 90, cue: "Lie still. Let the floor hold you. Notice your breath.", a: "lying" },
    ],
  },
  {
    id: "balance", name: "Steady on your feet", minutes: 6, kind: "stretch", hue: 100, next: "focus",
    when: "Next to a counter or sturdy chair you can hold. Going slowly is the practice.",
    moves: [
      { name: "Stand tall", secs: 30, cue: "Feet hip-width. Feel your weight spread across both feet.", a: "stand" },
      { name: "Weight shifts", secs: 50, cue: "Shift your weight slowly onto one foot, then the other. Both feet stay down.", a: "shiftLeft", b: "shiftRight", period: 6 },
      { name: "Heel raises", secs: 40, cue: "Rise onto your toes, pause, lower slowly. Fingertips on the counter.", a: "stand", b: "calfUp", period: 3 },
      { name: "One-foot stand", secs: 60, cue: "Shift onto one leg and lift the other foot just off the floor. Keep a hand on the counter.", easier: "Keep your toes on the floor and only lighten the foot.", a: "shiftLeft", sides: true },
      { name: "Sit to stand", secs: 50, cue: "From a chair, stand up, then sit down slowly. Try it without your hands.", easier: "Push off the armrests or your thighs.", a: "seated", b: "stand", period: 6 },
      { name: "Heel-to-toe walk", secs: 50, cue: "Walk a line, placing one heel just in front of the other toes. Stay within reach of the counter.", easier: "Leave a small gap between your feet.", a: "walkA", b: "walkB", period: 2.4 },
      { name: "Wide stance sink", secs: 40, cue: "Step your feet wide. Bend your knees a little, then stand tall again.", easier: "Use a narrower stance.", a: "stand", b: "horse", period: 6 },
      { name: "Finish", secs: 20, cue: "Stand quietly. Notice how your feet meet the floor.", a: "stand" },
    ],
  },
  {
    id: "brocades2", name: "Qigong: Eight Brocades, part two", minutes: 6, kind: "qigong", hue: 25, next: "energize",
    when: "After part one, or on its own. The last four movements of Ba Duan Jin, kept gentle.",
    moves: [
      { name: "Sway the head and tail", secs: 80, cue: "Knees soft, hands on your thighs. Shift to one side and let your body lean with it, then the other.", easier: "Stand taller and make the sway smaller.", a: "shiftLeft", b: "shiftRight", period: 8 },
      { name: "Reach up, fold down", secs: 80, cue: "Reach up, then slide your hands down the backs of your legs as far as is comfortable. Roll up slowly.", easier: "Stop at your knees and keep them bent.", a: "heavens", b: "fold", period: 10 },
      { name: "Press the fists", secs: 80, cue: "Sink a little. Soft fists at your waist. Press them slowly forward with wide eyes, then draw back.", a: "gather", b: "pushOut", period: 6 },
      { name: "Bounce on the toes", secs: 60, cue: "Rise onto your toes and let your heels drop softly. Keep it light.", easier: "Hold a chair back and keep your heels low.", a: "stand", b: "calfUp", period: 2 },
      { name: "Closing", secs: 40, cue: "Hands rest over your belly. Stand quietly and let your breath settle.", a: "soft" },
    ],
  },
  {
    id: "taichi2", name: "Tai chi: slow flow", minutes: 7, kind: "taichi", hue: 165, next: "meditate",
    when: "Standing, with room to open your arms. A longer, slower set to try after Tai chi basics.",
    moves: [
      { name: "Opening hands", secs: 60, cue: "Let your hands float up to chest height as you breathe in. Sink your knees and lower them as you breathe out.", a: "heavensDown", b: "gather", period: 8 },
      { name: "Rise and sink", secs: 50, cue: "Bend your knees a little, then rise. Keep your head level, as if it hangs from a thread.", a: "stand", b: "soft", period: 8 },
      { name: "Shift and settle", secs: 70, cue: "Pour your weight into one leg, pause, then pour it into the other. Slower than feels natural.", easier: "Hold a chair back with one hand.", a: "shiftLeft", b: "shiftRight", period: 10 },
      { name: "Cloud hands", secs: 100, cue: "One hand floats at face height, the other at your belly. Turn your waist and let them trade places.", a: "cloudL", b: "cloudR", period: 10 },
      { name: "Push and gather", secs: 70, cue: "Breathe out, push your palms gently forward. Breathe in, draw them back toward your chest.", a: "gather", b: "pushOut", period: 9 },
      { name: "Closing", secs: 50, cue: "Hands rest over your belly. Stand quietly and notice how you feel.", a: "soft" },
    ],
  },
  {
    id: "chair", name: "Chair stretch", minutes: 4, kind: "stretch", hue: 190, next: "relax",
    when: "Fully seated from start to finish. Use a sturdy chair that doesn't roll.",
    moves: [
      { name: "Sit tall", secs: 30, cue: "Feet flat, hands on your thighs. Grow tall through the top of your head.", a: "seated" },
      { name: "Seated reach", secs: 40, cue: "Interlace your fingers and press your palms up. Lower as you breathe out.", easier: "Reach one arm at a time.", a: "seated", b: "seatedReach", period: 6 },
      { name: "Chest opener", secs: 40, cue: "Hands behind you on the seat. Squeeze your shoulder blades and lift your chest.", a: "seated", b: "chestOpen", period: 6 },
      { name: "Seated twist", secs: 50, cue: "Turn from your belly, not your neck. Hold the chair back for support.", a: "seated", b: "seatedTwist", period: 8, sides: true },
      { name: "Twist side to side", secs: 40, cue: "Now flow slowly from one side to the other. Keep both feet planted.", a: "seatedTwist", b: "seatedTwistR", period: 8 },
      { name: "Wrist stretch", secs: 30, cue: "Arm out, gently draw your fingers back, then down.", a: "wristStretch", b: "wristStretch2", period: 5 },
      { name: "Settle", secs: 30, cue: "Hands on your thighs. Three slow breaths, each one a little longer on the way out.", a: "seated" },
    ],
  },
  {
    id: "strength", name: "Gentle strength", minutes: 7, kind: "strength", hue: 18, next: "energize",
    when: "Two or three times a week, with a day between. Use a sturdy chair and a clear bit of wall.",
    moves: [
      { name: "March on the spot", secs: 40, cue: "Lift one knee, then the other, swinging the opposite arm. This is the warm-up.", easier: "Hold a counter and lift your feet only a little.", a: "marchL", b: "marchR", period: 1.6 },
      { name: "Sit to stand", secs: 60, cue: "Stand up from the chair, then lower yourself slowly until you touch the seat.", easier: "Push off the armrests or your thighs.", a: "seated", b: "stand", period: 6 },
      { name: "Wall push-up", secs: 60, cue: "Hands on the wall at chest height. Bend your elbows to bring your chest toward the wall, then press away.", easier: "Stand closer to the wall.", a: "wallPush", b: "wallPushIn", period: 5 },
      { name: "Small squat", secs: 50, cue: "Feet a little wider than your hips. Sit back as if toward a chair, only as far as feels steady, then stand.", easier: "Hold the back of a chair and bend your knees less.", a: "stand", b: "squat", period: 6 },
      { name: "Heel raises", secs: 45, cue: "Rise onto your toes, pause, lower slowly. Fingertips on the wall.", a: "stand", b: "calfUp", period: 3 },
      { name: "Hip hinge", secs: 50, cue: "Soft knees. Fold forward from your hips with a long back, then stand tall by squeezing your seat.", easier: "Rest your hands on your thighs and go half as far.", a: "stand", b: "halfLift", period: 6 },
      { name: "Wall push-up", secs: 45, cue: "A second set. Go slower on the way in.", easier: "Stand closer to the wall.", a: "wallPush", b: "wallPushIn", period: 6 },
      { name: "Sit to stand", secs: 45, cue: "A second set. Lower for a slow count of three.", easier: "Push off the armrests or your thighs.", a: "seated", b: "stand", period: 7 },
      { name: "Shake it out", secs: 25, cue: "Stand tall, roll your shoulders and breathe.", a: "stand", b: "shrug", period: 4 },
    ],
  },
  {
    id: "chairstrength", name: "Chair strength", minutes: 5, kind: "strength", hue: 32, next: "focus",
    when: "Any time, in a sturdy chair without wheels. Sit toward the front of the seat. Every move stays seated.",
    moves: [
      { name: "Seated march", secs: 45, cue: "Sit tall. Lift one knee, lower it, then the other.", a: "seatedMarchL", b: "seatedMarchR", period: 2 },
      { name: "Leg straighten", secs: 60, cue: "Straighten one knee until the leg is long, hold a moment, and lower slowly.", easier: "Straighten only part of the way.", a: "seated", b: "seatedKickL", period: 5, sides: true },
      { name: "Overhead press", secs: 50, cue: "Hands by your shoulders. Press both arms up, then lower with control. No weights needed.", easier: "Press one arm at a time, or only to head height.", a: "seatedPress", b: "seatedPressUp", period: 5 },
      { name: "Seated twist", secs: 40, cue: "Turn from your belly and hold the chair back. This rests your arms.", a: "seated", b: "seatedTwist", period: 7, sides: true },
      { name: "Seated row", secs: 60, cue: "Reach both arms forward, then pull your elbows back and squeeze your shoulder blades together.", easier: "Make the movement smaller and slower.", a: "wristStretch", b: "chestOpen", period: 4 },
      { name: "Chest opener", secs: 30, cue: "Hands behind you, squeeze your shoulder blades and lift your chest.", a: "seated", b: "chestOpen", period: 5 },
    ],
  },
  {
    id: "core", name: "Floor core", minutes: 6, kind: "strength", hue: 350, next: "relax",
    when: "On a mat or carpet. Move slowly and keep breathing; none of this should strain your back.",
    moves: [
      { name: "Cat and cow", secs: 40, cue: "On hands and knees, round your back up, then let it dip. This is the warm-up.", a: "cat", b: "cow", period: 6 },
      { name: "Bird dog", secs: 70, cue: "Reach one arm forward and the opposite leg back until both are level. Pause, then return.", easier: "Slide only the leg back and keep both hands down.", a: "cat", b: "birdDog", period: 6, sides: true },
      { name: "Dead bug", secs: 70, cue: "On your back, knees above hips, arms up. Lower one leg and the opposite arm toward the floor, then return.", easier: "Keep your arms still and lower only one foot to tap the floor.", a: "deadBug", b: "deadBugOut", period: 6, sides: true },
      { name: "Bridge", secs: 60, cue: "Feet flat, knees bent. Press through your heels to lift your hips, pause, lower slowly.", easier: "Lift only a little off the floor.", a: "bridgeDown", b: "bridge", period: 6 },
      { name: "Sphinx", secs: 50, cue: "On your front, forearms down. Lift your chest gently and look ahead, then rest.", easier: "Stay lower, with your chin only just off the floor.", a: "proneRest", b: "sphinx", period: 8 },
      { name: "Child's pose", secs: 40, cue: "Sit back toward your heels and let your back round. Breathe slowly.", easier: "Lie on your back and hug your knees instead.", a: "child" },
    ],
  },
  {
    id: "standingyoga", name: "Standing yoga", minutes: 7, kind: "yoga", hue: 285, next: "meditate",
    when: "On a floor that isn't slippery, near a wall if you'd like a hand for balance.",
    moves: [
      { name: "Mountain reach", secs: 35, cue: "Stand tall. Breathe in as you reach up, out as you lower.", a: "stand", b: "reachTall", period: 6 },
      { name: "Chair pose", secs: 45, cue: "Bend your knees and sit back, arms reaching up. Rise and repeat with your breath.", easier: "Keep your hands on your hips and bend less.", a: "reach", b: "chairPose", period: 7 },
      { name: "Warrior two", secs: 80, cue: "Step your feet wide, arms out. Bend your front knee over your ankle and look along your front arm.", easier: "Take a shorter stance and bend less.", a: "wideStand", b: "warrior2", period: 8, sides: true },
      { name: "Triangle", secs: 70, cue: "Legs wide and straight. Reach to the side and lower your hand to your shin, top arm to the sky.", easier: "Rest your lower hand on your thigh.", a: "wideStand", b: "triangle", period: 9, sides: true },
      { name: "Tree", secs: 70, cue: "Stand on one leg with the other foot on your calf or ankle, never on the knee. Hands at your chest, then reach up if you feel steady.", easier: "Keep your toes on the floor, heel on your ankle, and a hand on the wall.", a: "tree", b: "treeUp", period: 9, sides: true },
      { name: "Soft forward fold", secs: 40, cue: "Bend your knees as much as you like and let your head hang heavy.", easier: "Rest your hands on your thighs instead.", a: "halfLift", b: "fold", period: 7 },
      { name: "Stand quietly", secs: 25, cue: "Feet under your hips. Notice your breath.", a: "stand" },
    ],
  },
];

export interface MoveFinding {
  title: string;
  stat: string;
  statLabel: string;
  body: string;
  evidence: Strength;
  source: Source;
  hue: number;
}

export const MOVE_FINDINGS: MoveFinding[] = [
  {
    title: "150 minutes a week", stat: "150", statLabel: "minutes of moderate activity a week, plus strength twice a week",
    body: "The World Health Organization recommends 150 to 300 minutes a week of moderate activity, like brisk walking, for adults, plus muscle strengthening on two or more days. Any amount is better than none, and it all adds up, even in short bouts.",
    evidence: "Strong", hue: 140, source: { text: "WHO guidelines on physical activity and sedentary behaviour, 2020", url: "https://www.who.int/publications/i/item/9789240015128" },
  },
  {
    title: "Steps add up", stat: "6–10k", statLabel: "daily steps where the benefit levels off",
    body: "Pooling 15 studies of about 47,000 adults, more daily steps meant lower risk of death. The benefit leveled off around 6,000 to 8,000 steps for people over 60 and 8,000 to 10,000 for younger adults. You don't need 10,000 to benefit.",
    evidence: "Moderate", hue: 40, source: { text: "Paluch AE et al. Daily steps and all-cause mortality. Lancet Public Health, 2022", url: "https://doi.org/10.1016/S2468-2667(21)00302-9" },
  },
  {
    title: "Tai chi prevents falls", stat: "~20%", statLabel: "fewer falls in older adults doing tai chi",
    body: "A Cochrane review of exercise for preventing falls found tai chi reduced the rate of falls in older adults living in the community by about a fifth. Balance and strength exercise reduced falls by about a quarter.",
    evidence: "Moderate", hue: 175, source: { text: "Sherrington C et al. Exercise for preventing falls in older people living in the community. Cochrane, 2019", url: "https://doi.org/10.1002/14651858.CD012424.pub2" },
  },
  {
    title: "Yoga and tai chi for back pain", stat: "1st", statLabel: "line: the American College of Physicians recommends movement before medicine",
    body: "For chronic low back pain, the American College of Physicians recommends non-drug options first, including exercise, yoga and tai chi.",
    evidence: "Moderate", hue: 280, source: { text: "Qaseem A et al. Noninvasive treatments for low back pain. Ann Intern Med, 2017", url: "https://doi.org/10.7326/M16-2367" },
  },
  {
    title: "Sauna and the heart", stat: "4–7×", statLabel: "a week linked with lower heart risk in Finnish men",
    body: "In a 20-year study of about 2,300 middle-aged Finnish men, those who used a sauna four to seven times a week had lower rates of fatal heart disease than once-a-week users. It's observational: sauna lovers may differ in other ways, and the study only included men.",
    evidence: "Weak", hue: 15, source: { text: "Laukkanen T et al. Sauna bathing and fatal cardiovascular events. JAMA Intern Med, 2015", url: "https://doi.org/10.1001/jamainternmed.2014.8187" },
  },
];

export const SAUNA = {
  how: [
    "Start with 5 to 10 minutes and build up to 15 or 20. Leave sooner if you feel dizzy, sick or uncomfortable.",
    "Drink water before and after. Skip alcohol before and during, which raises the risk of fainting and heart rhythm problems.",
    "Stand up slowly at the end, and cool down gradually with a lukewarm shower.",
  ],
  noGo: [
    "Pregnant",
    "Recent heart attack, unstable chest pain, or severe narrowing of the aortic valve",
    "Low blood pressure or prone to fainting",
    "Unwell with a fever",
    "Under the influence of alcohol or sedating medicine",
  ],
  source: { text: "Laukkanen JA et al. Cardiovascular and other health benefits of sauna bathing: a review of the evidence. Mayo Clin Proc, 2018", url: "https://doi.org/10.1016/j.mayocp.2018.04.008" } as Source,
};

// Listed lengths always come from the moves themselves, so they can't drift.
for (const r of ROUTINES) {
  if (r.kind !== "walk") r.minutes = Math.max(1, Math.round(r.moves.reduce((a, m) => a + m.secs, 0) / 60));
}
