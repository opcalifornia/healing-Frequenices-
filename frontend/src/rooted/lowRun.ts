/**
 * Noticing a run of low days, gently. Looks only at the person's own mood check-ins on this device. It never
 * diagnoses; it offers company and points to support.
 */
export interface LowRun { days: number; text: string; urgent: boolean }

export function lowRun(moods: Record<string, number | undefined>, today: string, dismissedOn?: string): LowRun | null {
  if (dismissedOn === today) return null;
  const t = Date.parse(`${today}T12:00:00Z`);
  const key = (i: number) => new Date(t - i * 86_400_000).toISOString().slice(0, 10);
  const last7 = Array.from({ length: 7 }, (_, i) => moods[key(i)]);
  const logged = last7.filter((m): m is number => m !== undefined);
  const low = logged.filter((m) => m <= 2).length;
  // Three low check-ins among the last seven days, with the most recent check-in also low.
  const latest = last7.find((m) => m !== undefined);
  if (low < 3 || latest === undefined || latest > 2) return null;
  const veryLow = logged.filter((m) => m === 1).length >= 3;
  return {
    days: low,
    urgent: veryLow,
    text: veryLow
      ? `You've marked ${low} very hard days this week. You don't have to carry that alone, and talking to someone can help.`
      : `You've had ${low} low days this week. That happens, and it's also worth being gentle with yourself and letting someone know.`,
  };
}
