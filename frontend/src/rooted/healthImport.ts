/**
 * Reads an Apple Health export (the export.zip from the Health app, or the export.xml inside it) entirely on the
 * device and reduces it to one small record per day. The file never leaves the browser. Exports can be hundreds of
 * megabytes, so the file is read as a stream and never held in memory whole.
 */

export interface HealthDay {
  steps?: number;
  /** Hours asleep, counted toward the day the person woke up. */
  sleepHours?: number;
  /** Resting heart rate, beats per minute. */
  restingHr?: number;
  /** Heart rate variability (SDNN), milliseconds. */
  hrv?: number;
  /** Apple "exercise minutes". */
  exerciseMin?: number;
}

const TYPES: Record<string, "steps" | "sleep" | "rhr" | "hrv" | "exercise"> = {
  HKQuantityTypeIdentifierStepCount: "steps",
  HKCategoryTypeIdentifierSleepAnalysis: "sleep",
  HKQuantityTypeIdentifierRestingHeartRate: "rhr",
  HKQuantityTypeIdentifierHeartRateVariabilitySDNN: "hrv",
  HKQuantityTypeIdentifierAppleExerciseTime: "exercise",
};

const attr = (tag: string, name: string): string | undefined => {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">") : undefined;
};

/** "2024-03-09 23:10:00 -0700" as wall-clock milliseconds (the time zone is ignored on purpose: a day is the day it was where the person was). */
function wall(s: string | undefined): number | null {
  const m = s && /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null;
}
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Collects records as they stream past and produces the per-day summary at the end. */
export class HealthCollector {
  /** day -> source -> total, so a phone and a watch counting the same steps aren't added together. */
  private sums: Record<"steps" | "sleep" | "bed" | "exercise", Map<string, Map<string, number>>> = { steps: new Map(), sleep: new Map(), bed: new Map(), exercise: new Map() };
  private avgs: Record<"rhr" | "hrv", Map<string, [number, number]>> = { rhr: new Map(), hrv: new Map() };
  records = 0;

  /** Feed one `<Record ...>` opening tag. */
  add(tag: string): void {
    const kind = TYPES[attr(tag, "type") ?? ""];
    if (!kind) return;
    const start = wall(attr(tag, "startDate"));
    const end = wall(attr(tag, "endDate")) ?? start;
    if (start === null || end === null) return;
    const source = attr(tag, "sourceName") ?? "";
    const raw = attr(tag, "value") ?? "";
    if (kind === "sleep") {
      const asleep = /SleepAnalysisAsleep/.test(raw);
      if (!asleep && !/SleepAnalysisInBed/.test(raw)) return; // "awake" stretches don't count
      const hours = (end - start) / 3_600_000;
      if (!(hours > 0) || hours > 24) return;
      // A stretch that starts before 6pm counts toward that day; later ones count toward the next morning.
      // Time in bed is only used for days with no measured sleep (a phone without a watch records only that).
      this.bump(asleep ? "sleep" : "bed", dayOf(start + 6 * 3_600_000), source, hours);
    } else {
      const v = Number(raw);
      if (!Number.isFinite(v) || v < 0) return;
      if (kind === "steps" || kind === "exercise") this.bump(kind, dayOf(start), source, v);
      else {
        const day = dayOf(start);
        const cur = this.avgs[kind].get(day) ?? [0, 0];
        this.avgs[kind].set(day, [cur[0] + v, cur[1] + 1]);
      }
    }
    this.records++;
  }

  private bump(kind: "steps" | "sleep" | "bed" | "exercise", day: string, source: string, v: number) {
    let d = this.sums[kind].get(day);
    if (!d) this.sums[kind].set(day, (d = new Map()));
    d.set(source, (d.get(source) ?? 0) + v);
  }

  result(): Record<string, HealthDay> {
    const out: Record<string, HealthDay> = {};
    const at = (day: string) => (out[day] ??= {});
    const best = (m: Map<string, number>) => Math.max(...m.values());
    for (const [day, m] of this.sums.steps) { const v = Math.round(best(m)); if (v > 0 && v < 150_000) at(day).steps = v; }
    for (const [day, m] of this.sums.exercise) { const v = Math.round(best(m)); if (v > 0 && v < 1440) at(day).exerciseMin = v; }
    for (const [day, m] of this.sums.sleep) { const v = Math.round(best(m) * 10) / 10; if (v >= 0.5 && v <= 18) at(day).sleepHours = v; }
    for (const [day, m] of this.sums.bed) { const v = Math.round(best(m) * 10) / 10; if (out[day]?.sleepHours === undefined && v >= 0.5 && v <= 18) at(day).sleepHours = v; }
    for (const [day, [sum, n]] of this.avgs.rhr) { const v = Math.round(sum / n); if (v >= 25 && v <= 150) at(day).restingHr = v; }
    for (const [day, [sum, n]] of this.avgs.hrv) { const v = Math.round(sum / n); if (v > 0 && v < 400) at(day).hrv = v; }
    return out;
  }
}

/** Parse export.xml text arriving in pieces. Pieces can split a tag anywhere. */
export async function parseHealthXml(chunks: AsyncIterable<string> | Iterable<string>, onProgress?: (chars: number, records: number) => void): Promise<{ days: Record<string, HealthDay>; records: number }> {
  const c = new HealthCollector();
  let buf = "";
  let seen = 0;
  const re = /<Record\s[^>]*>/g;
  for await (const chunk of chunks as AsyncIterable<string>) {
    seen += chunk.length;
    buf += chunk;
    re.lastIndex = 0;
    let last = 0;
    for (let m = re.exec(buf); m; m = re.exec(buf)) { c.add(m[0]); last = re.lastIndex; }
    // Keep only what could be the start of an unfinished tag.
    const open = buf.lastIndexOf("<", buf.length);
    buf = open >= last ? buf.slice(open) : "";
    if (buf.length > 1_000_000) buf = "";
    onProgress?.(seen, c.records);
  }
  return { days: c.result(), records: c.records };
}

/* ---------------- Reading the zip without unpacking it into memory ---------------- */

const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u32 = (v: DataView, o: number) => v.getUint32(o, true);
const u64 = (v: DataView, o: number) => Number(v.getBigUint64(o, true));
const view = async (b: Blob) => new DataView(await b.arrayBuffer());

interface ZipEntry { name: string; method: number; size: number; offset: number }

/** List the files in a zip by reading only its index at the end. */
export async function zipEntries(file: Blob): Promise<ZipEntry[]> {
  const tailStart = Math.max(0, file.size - 66_000);
  const tail = await view(file.slice(tailStart));
  let e = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (u32(tail, i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("That file isn't a zip.");
  let cdSize = u32(tail, e + 12);
  let cdOffset = u32(tail, e + 16);
  if (cdOffset === 0xffffffff || cdSize === 0xffffffff) {
    const loc = e - 20;
    if (loc < 0 || u32(tail, loc) !== 0x07064b50) throw new Error("That zip is too large to read here.");
    const rec = await view(file.slice(u64(tail, loc + 8), u64(tail, loc + 8) + 56));
    cdSize = u64(rec, 40);
    cdOffset = u64(rec, 48);
  }
  const cd = await view(file.slice(cdOffset, cdOffset + cdSize));
  const dec = new TextDecoder();
  const out: ZipEntry[] = [];
  for (let p = 0; p + 46 <= cd.byteLength && u32(cd, p) === 0x02014b50; ) {
    const nameLen = u16(cd, p + 28), extraLen = u16(cd, p + 30), commentLen = u16(cd, p + 32);
    let size = u32(cd, p + 20), usize = u32(cd, p + 24), offset = u32(cd, p + 42);
    for (let x = p + 46 + nameLen, end = x + extraLen; x + 4 <= end; ) {
      const id = u16(cd, x), len = u16(cd, x + 2);
      if (id === 1) {
        let q = x + 4;
        if (usize === 0xffffffff) { usize = u64(cd, q); q += 8; }
        if (size === 0xffffffff) { size = u64(cd, q); q += 8; }
        if (offset === 0xffffffff) offset = u64(cd, q);
      }
      x += 4 + len;
    }
    out.push({ name: dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLen)), method: u16(cd, p + 10), size, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

async function* textOf(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = stream.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const s = dec.decode(value, { stream: true });
    if (s) yield s;
  }
}

/** The text of the health records, as a stream, from either the zip or the xml file itself. */
export async function healthText(file: Blob): Promise<{ chunks: AsyncGenerator<string>; total: number }> {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const isZip = head[0] === 0x50 && head[1] === 0x4b;
  if (!isZip) return { chunks: textOf(file.stream() as ReadableStream<Uint8Array>), total: file.size };
  const entries = (await zipEntries(file)).filter((x) => /\.xml$/i.test(x.name) && !/cda/i.test(x.name));
  const entry = entries.find((x) => /(^|\/)export\.xml$/i.test(x.name)) ?? entries.sort((a, b) => b.size - a.size)[0];
  if (!entry) throw new Error("No health records were found in that zip. Choose the export.zip made by the Health app.");
  const lh = await view(file.slice(entry.offset, entry.offset + 30));
  if (u32(lh, 0) !== 0x04034b50) throw new Error("That zip couldn't be read.");
  const start = entry.offset + 30 + u16(lh, 26) + u16(lh, 28);
  const body = file.slice(start, start + entry.size).stream() as ReadableStream<Uint8Array>;
  if (entry.method === 0) return { chunks: textOf(body), total: entry.size };
  if (entry.method !== 8 || typeof DecompressionStream === "undefined") throw new Error("This browser can't open the zip. Unzip it first, then choose export.xml.");
  return { chunks: textOf(body.pipeThrough(new DecompressionStream("deflate-raw") as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)), total: entry.size * 12 };
}

/** Read an Apple Health export file into per-day records. `onProgress` gets a rough fraction from 0 to 1. */
export async function importHealthFile(file: Blob, onProgress?: (fraction: number, records: number) => void) {
  const { chunks, total } = await healthText(file);
  const res = await parseHealthXml(chunks, (chars, records) => onProgress?.(Math.min(0.99, chars / Math.max(1, total)), records));
  if (!res.records) throw new Error("That file has no steps, sleep or heart data in it. In the Health app, tap your picture, then Export All Health Data.");
  return res;
}

/** A plain summary of what an import holds, for showing the person before and after. */
export function healthSummary(days: Record<string, HealthDay>) {
  const keys = Object.keys(days).sort();
  const count = (k: keyof HealthDay) => keys.filter((d) => days[d][k] !== undefined).length;
  return { days: keys.length, from: keys[0], to: keys[keys.length - 1], steps: count("steps"), sleep: count("sleepHours"), restingHr: count("restingHr"), hrv: count("hrv"), exercise: count("exerciseMin") };
}
