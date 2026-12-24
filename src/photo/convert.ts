import { durationTicks, measureTicks, splitInMeasure } from '../model/duration';
import { createProject, note, rest } from '../model/factory';
import { newId } from '../model/id';
import { keyAlter } from '../model/pitch';
import { setLayout } from '../model/staves';
import type { Artic, Barline, DurBase, Duration, Dynamic, MusicEvent, Pitch, Project, Step, TupletRef } from '../model/types';
import { RepairSchema, ScoreSchema, type PhotoMeasure, type PhotoNote, type PhotoRepair, type PhotoScore, type RepairProblem } from './schema';

const DUR: Record<PhotoNote['dur'], DurBase> = { w: 1, h: 2, q: 4, e: 8, s: 16, t: 32 };

const ACC: Record<string, number> = { n: 0, '♮': 0, '#': 1, '♯': 1, '##': 2, x: 2, '𝄪': 2, b: -1, '♭': -1, bb: -2, '𝄫': -2 };

/** Yazılı perde: harf, oktav ve (varsa) basılı değiştirici. "F5" → değiştirici yok; "Fn5" → natürel. */
export function parseWritten(s: string): { step: Step; octave: number; acc: number | null } | null {
  const m = /^\s*([A-Ga-g])(##|#|x|𝄪|bb|b|♯|♭|𝄫|n|♮)?\s*(-?\d)\s*$/.exec(s);
  if (!m) return null;
  return { step: m[1].toUpperCase() as Step, octave: Number(m[3]), acc: m[2] === undefined ? null : ACC[m[2]] };
}

/** "F#4", "Bb3", "C##5", "Ebb2", "Cx4" → Perde (değiştirici yoksa 0). Geçersizse null. */
export function parsePitch(s: string): Pitch | null {
  const w = parseWritten(s);
  return w ? { step: w.step, octave: w.octave, alter: w.acc ?? 0 } : null;
}

/**
 * Eski sunucu yanıtlarını (perdeler duyulduğu gibi, yeni alanlar yok) yeni biçime tamamlar.
 * Güvenilmez veriyi değiştirmeden önce yalnız nesne olup olmadığına bakar; asıl doğrulama şemadadır.
 */
export function normalizeScore(raw: unknown): { score: unknown; sounding: boolean } {
  if (!raw || typeof raw !== 'object') return { score: raw, sounding: false };
  const r = raw as Record<string, unknown>;
  if (r.pitchMode === 'written') return { score: raw, sounding: false };
  const fixNote = (x: unknown) =>
    x && typeof x === 'object' ? { grace: false, artic: [], dyn: null, ...(x as object) } : x;
  const measures = Array.isArray(r.measures)
    ? r.measures.map((m) =>
        m && typeof m === 'object'
          ? {
              ending: null,
              sign: null,
              jump: null,
              lower: null,
              ...(m as object),
              notes: Array.isArray((m as { notes?: unknown }).notes) ? (m as { notes: unknown[] }).notes.map(fixNote) : (m as { notes?: unknown }).notes,
            }
          : m,
      )
    : r.measures;
  return { score: { lowerClef: null, ...r, pitchMode: 'written', measures }, sounding: true };
}

export function parseScore(raw: unknown, what = 'Sunucu yanıtı'): { score: PhotoScore; sounding: boolean } {
  const { score, sounding } = normalizeScore(raw);
  const ok = ScoreSchema.safeParse(score);
  if (!ok.success) throw new Error(`${what} beklenen biçimde değil: ${ok.error.issues[0]?.message ?? ''}`);
  return { score: ok.data, sounding };
}

export interface PhotoImportReport {
  project: Project;
  /** Süresi usule uymayan ölçüler (1 tabanlı) ve ne olduğu */
  badBars: { measure: number; detail: string }[];
  uncertain: { measure: number; note: string }[];
  warnings: string[];
}

const VALID_UNITS = [1, 2, 4, 8, 16, 32];

function meterOf(s: PhotoScore) {
  const unit = VALID_UNITS.includes(s.meter.unit) ? s.meter.unit : 4;
  const count = Math.max(1, Math.min(32, s.meter.count));
  const groups = unit >= 8 && count % 3 === 0 && count > 3 ? Array(count / 3).fill(3) : Array(count).fill(1);
  return { count, unit, groups };
}

/** Bir portenin ölçüdeki süresi (tick; süsleme notaları sayılmaz). */
export function notesTicks(notes: PhotoNote[]): number {
  let t = 0;
  for (const x of notes) {
    if (x.grace) continue;
    const d = durationTicks({ base: DUR[x.dur], dots: Math.max(0, Math.min(2, x.dots)) as 0 | 1 | 2 });
    t += x.triplet ? (d * 2) / 3 : d;
  }
  return Math.round(t);
}

const allRests = (notes: PhotoNote[]) => notes.every((x) => x.rest || x.grace);

/** İlk ölçü kısa ve son ölçü onu tamamlıyorsa (ya da tek ölçü varsa) öncüldür (anacrusis). */
function pickupInfo(s: PhotoScore, full: number): { pickup: boolean; complementary: boolean } {
  const first = s.measures[0];
  if (!first || allRests(first.notes)) return { pickup: false, complementary: false };
  const t0 = notesTicks(first.notes);
  if (t0 >= full) return { pickup: false, complementary: false };
  const last = s.measures[s.measures.length - 1];
  const tl = s.measures.length > 1 ? notesTicks(last.notes) : 0;
  return { pickup: true, complementary: s.measures.length > 1 && t0 + tl === full };
}

/**
 * Süresi tutmayan ölçüler (ikinci okuma için). Tamamen es olan ölçüler (ölçü esi) ve kendini tamamlayan öncül sayılmaz.
 */
export function findProblems(raw: PhotoScore): RepairProblem[] {
  const meter = meterOf(raw);
  const full = measureTicks(meter);
  const { complementary } = pickupInfo(raw, full);
  const out: RepairProblem[] = [];
  raw.measures.forEach((m, i) => {
    const parts: string[] = [];
    const staves: [string, PhotoNote[] | null][] = [['üst porte', m.notes], ['alt porte', m.lower]];
    for (const [name, notes] of staves) {
      if (!notes || allRests(notes)) continue;
      const t = notesTicks(notes);
      if (t === full) continue;
      if (complementary && (i === 0 || i === raw.measures.length - 1)) continue;
      parts.push(`${m.lower ? name + ': ' : ''}süreler toplamı ${fmt(t)}, usul ${fmt(full)}`);
    }
    if (parts.length) out.push({ measure: i + 1, detail: parts.join('; ') });
  });
  return out;
}

/** İkinci okumanın sonucunu uygular: yeniden okunan ölçü ancak süresi tutuyorsa (ya da daha yakınsa) alınır. */
export function applyRepair(score: PhotoScore, raw: unknown): { score: PhotoScore; fixed: number[] } {
  const ok = RepairSchema.safeParse(raw);
  if (!ok.success) return { score, fixed: [] };
  const rep: PhotoRepair = ok.data;
  const full = measureTicks(meterOf(score));
  const err = (m: PhotoMeasure) =>
    (allRests(m.notes) ? 0 : Math.abs(notesTicks(m.notes) - full)) + (m.lower && !allRests(m.lower) ? Math.abs(notesTicks(m.lower) - full) : 0);
  const measures = [...score.measures];
  const fixed: number[] = [];
  for (const { number, measure } of rep.measures) {
    const i = number - 1;
    if (i < 0 || i >= measures.length) continue;
    if (!measures[i].lower) measure.lower = null;
    if (err(measure) < err(measures[i])) {
      measures[i] = measure;
      fixed.push(number);
    }
  }
  // Düzelen ölçülerin eski şüphe notları yerine ikinci okumanınkiler.
  const uncertain = [
    ...score.uncertain.filter((u) => !fixed.includes(u.measure)),
    ...rep.uncertain.filter((u) => fixed.includes(u.measure)),
  ].sort((a, b) => a.measure - b.measure);
  return { score: { ...score, measures, uncertain }, fixed };
}

/**
 * Sayfa sayfa gelen sonuçları tek esere birleştirir: üst bilgiler ilk sayfadan
 * (boşsa sonrakilerden), ölçüler art arda, şüpheli yerlerin ölçü numaraları kaydırılır.
 */
export function mergePages(raws: unknown[]): unknown {
  if (raws.length === 1) return raws[0];
  const pages: PhotoScore[] = [];
  let sounding = false;
  for (const [i, r] of raws.entries()) {
    const p = parseScore(r, `Sayfa ${i + 1}: sunucu yanıtı`);
    sounding ||= p.sounding;
    pages.push(p.score);
  }
  const first = pages[0];
  const out: PhotoScore = { ...first, measures: [], uncertain: [] };
  out.title = pages.find((p) => p.title.trim())?.title ?? '';
  out.composer = pages.find((p) => p.composer.trim())?.composer ?? '';
  out.tempo = pages.find((p) => p.tempo)?.tempo ?? null;
  out.lowerClef = pages.find((p) => p.lowerClef)?.lowerClef ?? null;
  for (const [i, p] of pages.entries()) {
    const offset = out.measures.length;
    out.measures.push(...p.measures);
    out.uncertain.push(...p.uncertain.map((u) => ({ ...u, measure: u.measure + offset, note: pages.length > 1 ? `(Sayfa ${i + 1}) ${u.note}` : u.note })));
  }
  // Eski sunucu (duyulan perdeler): işaret kaldırılır ki çeviride armatür yeniden uygulanmasın.
  return sounding ? { ...out, pitchMode: undefined } : out;
}

/**
 * Yazılı perdeleri duyulan perdelere çevirir (bir porte için, ölçü ölçü):
 * basılı değiştirici > ölçüde aynı yer ve oktavda daha önce basılmış değiştirici > bağla gelen notanın perdesi > armatür.
 */
export function writtenToSounding(measures: PhotoNote[][], fifths: number): Pitch[][][] {
  let tied: Pitch[] = [];
  return measures.map((notes) => {
    const carried = new Map<string, number>();
    return notes.map((x) => {
      if (x.rest) {
        tied = [];
        return [];
      }
      const out: Pitch[] = [];
      for (const s of x.pitches) {
        const w = parseWritten(s);
        if (!w) continue;
        const k = `${w.step}${w.octave}`;
        let alter: number;
        if (w.acc !== null) {
          alter = w.acc;
          carried.set(k, alter);
        } else if (carried.has(k)) alter = carried.get(k)!;
        else {
          const t = tied.find((p) => p.step === w.step && p.octave === w.octave);
          alter = t ? t.alter : keyAlter(w.step, fifths);
        }
        out.push({ step: w.step, octave: w.octave, alter: alter as Pitch['alter'] });
      }
      if (!x.grace) tied = x.tie ? out : [];
      return out;
    });
  });
}

export function photoToProject(raw: unknown): PhotoImportReport {
  const { score: s, sounding: asSounding } = parseScore(raw);
  const warnings: string[] = [];
  const meter = meterOf(s);
  if (meter.unit !== s.meter.unit) warnings.push(`Usul ${s.meter.count}/${s.meter.unit} okunamadı, ${meter.count}/${meter.unit} alındı.`);
  const fifths = Math.max(-7, Math.min(7, s.key.fifths));
  const full = measureTicks(meter);
  const n = Math.max(1, s.measures.length);
  let p = createProject({ title: s.title.trim() || 'Fotoğraftan nota', composer: s.composer.trim(), meter, clef: s.clef, measures: n, folderId: 'fotograftan-nota' });
  p.key = { fifths, mode: s.key.mode };
  if (s.tempo && s.tempo >= 20 && s.tempo <= 300) p.tempo = s.tempo;
  const piano = s.measures.some((m) => m.lower && m.lower.length);
  if (piano) {
    p = setLayout(p, 'piano');
    p.staves[0].clef = s.clef;
    p.staves[1].clef = s.lowerClef ?? 'F';
  }
  const badBars: PhotoImportReport['badBars'] = [];
  const { pickup, complementary } = pickupInfo(s, full);
  if (pickup && complementary) warnings.push('1. ölçü öncül olarak yazıldı (eksik süre başa es olarak kondu).');
  let graceCount = 0;

  const staffData: PhotoNote[][][] = [s.measures.map((m) => m.notes), ...(piano ? [s.measures.map((m) => m.lower ?? [])] : [])];
  staffData.forEach((measures, si) => {
    const pitches = asSounding
      ? measures.map((ns) => ns.map((x) => (x.rest ? [] : x.pitches.map(parsePitch).filter((q): q is Pitch => !!q))))
      : writtenToSounding(measures, fifths);
    measures.forEach((notes, i) => {
      const events: MusicEvent[] = [];
      let ticks = 0;
      let tupletId: string | null = null;
      let tupletCount = 0;
      notes.forEach((x, j) => {
        if (x.grace) {
          graceCount++;
          return;
        }
        const dur: Duration = { base: DUR[x.dur], dots: Math.max(0, Math.min(2, x.dots)) as 0 | 1 | 2 };
        const ps = pitches[i][j];
        if (!x.rest && ps.length !== x.pitches.length) warnings.push(`${i + 1}. ölçüde okunamayan perde: ${x.pitches.join(', ')}`);
        const extra: { chord?: string; tuplet?: TupletRef; artic?: Artic[]; dyn?: Dynamic } = {};
        if (x.chord?.trim()) extra.chord = x.chord.trim();
        const artic = [...new Set(x.artic)].filter((a) => !x.rest || a === 'ferm');
        if (artic.length) extra.artic = artic;
        if (x.dyn) extra.dyn = x.dyn;
        if (x.triplet) {
          if (!tupletId || tupletCount >= 3) {
            tupletId = newId('t');
            tupletCount = 0;
          }
          extra.tuplet = { id: tupletId, num: 3, numbase: 2 };
          tupletCount++;
        } else tupletId = null;
        const e: MusicEvent =
          ps.length && !x.rest
            ? note(ps, dur, { ...extra, ...(x.tie ? { tieNext: true } : {}), ...(x.lyric?.trim() ? { lyric: x.lyric.trim() } : {}) })
            : rest(dur, extra);
        events.push(e);
        ticks += x.triplet ? (durationTicks(dur) * 2) / 3 : durationTicks(dur);
      });
      ticks = Math.round(ticks);
      const label = piano ? (si === 0 ? 'sağ el: ' : 'sol el: ') : '';
      let out = events;
      if (!events.length || events.every((e) => e.kind === 'rest')) {
        // Ölçü esi (ya da boş ölçü): ölçüyü tam dolduran es.
        const fermata = events.some((e) => e.artic?.includes('ferm'));
        out = splitInMeasure(meter, 0, full).map((d) => rest(d, fermata ? { artic: ['ferm'] } : {}));
      } else if (ticks < full) {
        const fill = splitInMeasure(meter, i === 0 ? 0 : ticks, full - ticks).map((d) => rest(d));
        if (i === 0 && pickup) {
          // Öncül: notalar ölçünün sonunda, eksik süre başa es.
          out = [...fill, ...events];
          if (!complementary) badBars.push({ measure: 1, detail: `${label}${fmt(ticks)} / ${fmt(full)} — öncül olarak yazıldı, kontrol edin` });
        } else {
          out = [...events, ...fill];
          const lastPickup = complementary && i === n - 1;
          if (!lastPickup) badBars.push({ measure: i + 1, detail: `${label}${fmt(ticks)} / ${fmt(full)} — eksik süre esle tamamlandı` });
        }
      } else if (ticks > full) {
        badBars.push({ measure: i + 1, detail: `${label}${fmt(ticks)} / ${fmt(full)} — fazla süre, kontrol edin` });
      }
      p.staves[si].voices[0].bars[i] = { events: out };
    });
    // Son ölçüdeki bağ boşa çıkmasın.
    const lastBar = p.staves[si].voices[0].bars[n - 1];
    const last = lastBar.events[lastBar.events.length - 1];
    if (last?.kind === 'note' && last.tieNext) delete last.tieNext;
  });
  if (graceCount) warnings.push(`${graceCount} süsleme notası (çarpma) yazılmadı.`);

  s.measures.forEach((m, i) => {
    const right: Barline = i === n - 1 && m.right === 'single' ? 'end' : m.right;
    p.measures[i] = {
      ...p.measures[i],
      right,
      ...(m.left === 'repeat-start' ? { left: 'repeat-start' as const } : {}),
      ...(m.ending && m.ending >= 1 && m.ending <= 4 ? { ending: m.ending } : {}),
      ...(m.sign ? { sign: m.sign } : {}),
      ...(m.jump ? { jump: m.jump } : {}),
    };
  });
  badBars.sort((a, b) => a.measure - b.measure);
  const uncertain = s.uncertain.filter((u) => u.note.trim()).map((u) => ({ measure: Math.max(1, Math.min(n, u.measure)), note: u.note.trim() }));
  p.photo = { badBars, uncertain };
  return { project: p, badBars, uncertain, warnings };
}

/** Tick → okunur süre (dörtlük cinsinden). */
function fmt(t: number): string {
  const q = t / 480;
  return Number.isInteger(q) ? `${q} dörtlük` : `${Math.round(q * 100) / 100} dörtlük`;
}
