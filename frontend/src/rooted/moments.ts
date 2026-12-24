/** Short breathing sessions named for the moment someone is in, each pointing at a technique the app already teaches. */
export interface Moment { id: string; label: string; when: string; technique: string; minutes: number; why: string }

export const MOMENTS: Moment[] = [
  { id: "before", label: "Before something big", when: "A presentation, an interview, a hard conversation.", technique: "box", minutes: 2, why: "Even counts give your attention something steady to hold." },
  { id: "racing", label: "Mind won't slow down", when: "Thoughts running ahead of you.", technique: "sigh", minutes: 1, why: "Two breaths in and a long breath out is the quickest reset the app teaches." },
  { id: "night", label: "Awake at 3am", when: "In bed, wide awake.", technique: "478", minutes: 3, why: "A long, slow exhale suits lying down with the lights off." },
  { id: "after", label: "After an argument", when: "Still wound up and replaying it.", technique: "coherent", minutes: 3, why: "A slow, even rhythm of about six breaths a minute." },
  { id: "slump", label: "Afternoon slump", when: "Heavy eyes, low energy.", technique: "power", minutes: 3, why: "Faster breathing to wake the body. Sit down for it." },
  { id: "wait", label: "Waiting or queuing", when: "A spare minute, eyes open.", technique: "calm", minutes: 1, why: "In for four, out for six, without anyone noticing." },
];
