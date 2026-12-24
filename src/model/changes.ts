/**
 * Eser içi değişimler: usul, ton ve tempo bir ölçüden itibaren değişebilir (`MeasureMeta.meter/key/tempo`).
 * Değişim yazılmayan ölçü, önceki ölçünün değerini sürdürür; ilk bölge eserin kendi değerini kullanır.
 */
import { measureTicks } from './duration';
import { barTicks, emptyBar, newMeasureMeta } from './factory';
import { rebar } from './rebar';
import type { KeySig, MeasureMeta, Meter, Project } from './types';

export const sameMeter = (a: Meter, b: Meter) => a.count === b.count && a.unit === b.unit && a.groups.join() === b.groups.join();
export const sameKey = (a: KeySig, b: KeySig) => a.fifths === b.fifths && a.mode === b.mode;

/** Her ölçünün usulü (dizi, ölçü sırasıyla). */
export function metersOf(p: Project): Meter[] {
  let m = p.meter;
  return p.measures.map((x) => (m = x.meter ?? m));
}

export function meterAt(p: Project, bar: number): Meter {
  for (let i = Math.min(bar, p.measures.length - 1); i >= 0; i--) {
    const m = p.measures[i]?.meter;
    if (m) return m;
  }
  return p.meter;
}

export function keysOf(p: Project): KeySig[] {
  let k = p.key;
  return p.measures.map((x) => (k = x.key ?? k));
}

export function keyAt(p: Project, bar: number): KeySig {
  for (let i = Math.min(bar, p.measures.length - 1); i >= 0; i--) {
    const k = p.measures[i]?.key;
    if (k) return k;
  }
  return p.key;
}

export function tempoAt(p: Project, bar: number): number {
  for (let i = Math.min(bar, p.measures.length - 1); i >= 0; i--) {
    const t = p.measures[i]?.tempo;
    if (t) return t;
  }
  return p.tempo;
}

/** Eserde ölçü düzeyinde usul değişimi var mı. */
export const hasMeterChanges = (p: Project) => p.measures.some((m, i) => i > 0 && m.meter);

function setField<K extends 'key' | 'tempo' | 'meter'>(m: MeasureMeta, k: K, v: MeasureMeta[K] | undefined): MeasureMeta {
  const r = { ...m, [k]: v };
  if (v === undefined) delete r[k];
  return r;
}

/** Değeri önceki bölgeyle aynı olan (gereksiz) değişimleri temizler. */
function tidy(p: Project): Project {
  let m = p.meter;
  let k = p.key;
  let t = p.tempo;
  const measures = p.measures.map((x, i) => {
    let r = x;
    if (i === 0) {
      // İlk ölçüdeki değişim eserin kendi değeridir.
      r = setField(setField(setField(r, 'meter', undefined), 'key', undefined), 'tempo', undefined);
      return r;
    }
    if (r.meter) r = sameMeter(r.meter, m) ? setField(r, 'meter', undefined) : ((m = r.meter), r);
    if (r.key) r = sameKey(r.key, k) ? setField(r, 'key', undefined) : ((k = r.key), r);
    if (r.tempo) r = r.tempo === t ? setField(r, 'tempo', undefined) : ((t = r.tempo), r);
    return r;
  });
  return { ...p, measures };
}

/** `bar` ölçüsünden itibaren tonu değiştirir (undefined: değişimi kaldır). 0. ölçü eserin kendi tonudur. */
export function setKeyChange(p: Project, bar: number, key: KeySig | undefined): Project {
  if (bar <= 0) return key ? tidy({ ...p, key }) : p;
  return tidy({ ...p, measures: p.measures.map((m, i) => (i === bar ? setField(m, 'key', key) : m)) });
}

/** `bar` ölçüsünden itibaren tempoyu değiştirir (undefined: kaldır). */
export function setTempoChange(p: Project, bar: number, tempo: number | undefined): Project {
  if (bar <= 0) return tempo ? tidy({ ...p, tempo }) : p;
  const t = tempo === undefined ? undefined : Math.max(20, Math.min(300, Math.round(tempo)));
  return tidy({ ...p, measures: p.measures.map((m, i) => (i === bar ? setField(m, 'tempo', t) : m)) });
}

/**
 * `bar` ölçüsünden itibaren usulü değiştirir (undefined: değişimi kaldırır, önceki usul sürer).
 * Değişimin etkilediği bölge (sonraki usul değişimine kadar) yeni usule göre yeniden ölçülenir.
 */
export function setMeterChange(p: Project, bar: number, meter: Meter | undefined): Project {
  const start = Math.max(0, Math.min(bar, p.measures.length - 1));
  let end = p.measures.length;
  for (let i = start + 1; i < p.measures.length; i++)
    if (p.measures[i].meter) {
      end = i;
      break;
    }
  const target = meter ?? (start === 0 ? p.meter : meterAt(p, start - 1));
  const slice = (xs: MeasureMeta[]) => xs.slice(start, end).map((m, i) => (i === 0 ? setField(m, 'meter', undefined) : m));
  const sub: Project = {
    ...p,
    meter: meterAt(p, start),
    measures: slice(p.measures),
    staves: p.staves.map((s) => ({ ...s, voices: s.voices.map((v) => ({ ...v, bars: v.bars.slice(start, end) })) })),
  };
  // Tüm eser değişiyorsa en az eski ölçü sayısı kadar ölçü kalır ("Ölçüle" ile aynı). Bölge eserin
  // ortasındaysa süresi (sondaki boş ölçüler dahil) korunur; sonraki bölge yerinden kaymaz.
  const whole = start === 0 && end === p.measures.length;
  const ticks = Math.max(0, ...sub.staves.flatMap((s) => s.voices.map((v) => v.bars.reduce((a, b) => a + barTicks(b), 0))));
  const minCount = whole ? Math.max(1, sub.measures.length) : Math.max(1, Math.ceil(ticks / measureTicks(target)));
  const r = rebar(sub, target, { minCount });
  const head = r.measures.map((m, i) => (i === 0 && start > 0 ? setField(m, 'meter', meter ? target : undefined) : m));
  const out: Project = {
    ...p,
    meter: start === 0 ? target : p.meter,
    measures: [...p.measures.slice(0, start), ...head, ...p.measures.slice(end)],
    staves: p.staves.map((s, si) => ({
      ...s,
      voices: s.voices.map((v, vi) => ({ ...v, bars: [...v.bars.slice(0, start), ...r.staves[si].voices[vi].bars, ...v.bars.slice(end)] })),
    })),
  };
  return tidy(out);
}

/** Eksik ölçüyü (ses sayısı ölçü sayısına yetmezse) o ölçünün usulüyle tamamlar. */
export function padVoices(p: Project): Project {
  const ms = metersOf(p);
  return {
    ...p,
    staves: p.staves.map((s) => ({
      ...s,
      voices: s.voices.map((v) => (v.bars.length >= ms.length ? v : { ...v, bars: [...v.bars, ...ms.slice(v.bars.length).map((m) => emptyBar(m))] })),
    })),
  };
}

export { newMeasureMeta };

/** "Ölçüle": her usul bölgesini kendi usulüyle yeniden ölçüler (sondan başa: önceki bölgelerin sırası bozulmaz). */
export function rebarAll(p: Project): Project {
  const starts = [0, ...p.measures.map((m, i) => (i > 0 && m.meter ? i : -1)).filter((i) => i > 0)];
  let q = p;
  for (const s of starts.reverse()) q = setMeterChange(q, s, s === 0 ? q.meter : meterAt(q, s));
  return q;
}
