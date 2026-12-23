import type { PluginListenerHandle } from "@capacitor/core";
import { isNative } from "./native";
import { RootedHeart } from "./heartNative";
import type { HealthDay } from "./healthImport";

/**
 * Apple Health in the Rooted iPhone app: a daily summary of sleep, steps, resting heart rate, HRV and exercise
 * minutes, read straight from the phone. Read-only. In a browser none of this exists; the Health page offers a
 * file import there instead.
 */
interface HealthPlugin {
  requestHealthRead(): Promise<{ granted: boolean }>;
  readDailyHealth(options: { days: number }): Promise<{ days: Record<string, Record<string, number>> }>;
  setWidgetData(options: { json: string }): Promise<void>;
  addListener(event: "openPath", cb: (d: { path: string }) => void): Promise<PluginListenerHandle>;
}
const plugin = RootedHeart as unknown as HealthPlugin;

export const healthNativeAvailable = (): boolean => isNative();

/** Tidy what the phone returns into the same per-day shape the file import produces. */
export function cleanHealthDays(raw: Record<string, Record<string, number>>): Record<string, HealthDay> {
  const out: Record<string, HealthDay> = {};
  const ok = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
  for (const [day, d] of Object.entries(raw ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const h: HealthDay = {};
    if (ok(d.steps, 1, 150_000)) h.steps = Math.round(d.steps);
    if (ok(d.sleepHours, 0.5, 18)) h.sleepHours = Math.round(d.sleepHours * 10) / 10;
    if (ok(d.restingHr, 25, 150)) h.restingHr = Math.round(d.restingHr);
    if (ok(d.hrv, 1, 400)) h.hrv = Math.round(d.hrv);
    if (ok(d.exerciseMin, 1, 1440)) h.exerciseMin = Math.round(d.exerciseMin);
    if (Object.keys(h).length) out[day] = h;
  }
  return out;
}

/** Ask permission (iOS shows its own sheet) and read the last `days` days. */
export async function readAppleHealth(days = 90): Promise<Record<string, HealthDay>> {
  await plugin.requestHealthRead();
  const res = await plugin.readDailyHealth({ days });
  return cleanHealthDays(res.days);
}

export interface WidgetToday { day: string; checkedIn: boolean; waterMl: number; waterGoalMl: number; next: string; done: number }

/** Hand the Home Screen widget today's summary. Quietly does nothing where there is no widget. */
export function pushWidget(today: WidgetToday): void {
  if (!isNative()) return;
  void plugin.setWidgetData({ json: JSON.stringify(today) }).catch(() => undefined);
}

/** Open the right screen when the widget (rooted://quick) is tapped. */
export function onOpenPath(cb: (path: string) => void): () => void {
  if (!isNative()) return () => undefined;
  let handle: PluginListenerHandle | undefined;
  void plugin.addListener("openPath", (d) => { if (/^\/[a-z/-]*$/.test(d.path)) cb(d.path); }).then((h) => { handle = h; }).catch(() => undefined);
  return () => void handle?.remove();
}
