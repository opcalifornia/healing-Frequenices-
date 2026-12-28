/** A text size setting for the whole app, kept on the device. The app's sizes are relative, so one number scales them all. */
export const TEXT_SIZES = [{ id: "normal", label: "Standard", pct: 100 }, { id: "large", label: "Large", pct: 112.5 }, { id: "larger", label: "Larger", pct: 125 }] as const;
export type TextSize = (typeof TEXT_SIZES)[number]["id"];
const KEY = "rooted-text-size";

export function getTextSize(): TextSize {
  try { const v = localStorage.getItem(KEY); if (TEXT_SIZES.some((t) => t.id === v)) return v as TextSize; } catch { /* private mode */ }
  return "normal";
}
export function applyTextSize(size: TextSize = getTextSize()): void {
  const pct = TEXT_SIZES.find((t) => t.id === size)?.pct ?? 100;
  document.documentElement.style.fontSize = pct === 100 ? "" : `${pct}%`;
  // Lets the stylesheet relax fixed heights and no-wrap rules when the words are bigger.
  if (pct === 100) delete document.documentElement.dataset.text; else document.documentElement.dataset.text = size;
}
export function setTextSize(size: TextSize): void {
  try { localStorage.setItem(KEY, size); } catch { /* private mode */ }
  applyTextSize(size);
}
