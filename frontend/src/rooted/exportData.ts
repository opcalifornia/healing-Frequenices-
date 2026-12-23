/** Everything Rooted has stored on this device, as one file the person can keep. Sign-in tokens are left out. */
export function collectLocalData(store: Pick<Storage, "length" | "key" | "getItem"> = localStorage): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (!k || !/^(rooted-|hf-)/.test(k) || /token|auth|session/i.test(k)) continue;
    const raw = store.getItem(k);
    if (raw === null) continue;
    try { out[k] = JSON.parse(raw); } catch { out[k] = raw; }
  }
  return out;
}

export function downloadLocalData(): void {
  const blob = new Blob([JSON.stringify({ app: "Rooted", exportedAt: new Date().toISOString(), data: collectLocalData() }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `rooted-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
