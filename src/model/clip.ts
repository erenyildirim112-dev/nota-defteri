/**
 * Ölçü seçimi işlemleri: kopyala, kes, yapıştır, sil, boşalt, çoğalt.
 * Pano yalnız olayları taşır (ölçü çizgileri, volta, yönlendirme kopyalanmaz); her yapıştırmada kimlikler yenilenir.
 */
import { meterAt, metersOf, sameMeter } from './changes';
import { emptyBar, newMeasureMeta } from './factory';
import { newId } from './id';
import type { Bar, MeasureMeta, Meter, MusicEvent, Project } from './types';

export interface Clip {
  /** Kopyalanan ölçülerin usulleri. */
  meters: Meter[];
  /** [porte][ses][ölçü] */
  bars: Bar[][][];
}

export interface Range {
  from: number;
  to: number;
}

export const normRange = (r: Range): Range => (r.from <= r.to ? r : { from: r.to, to: r.from });

export function copyMeasures(p: Project, r0: Range): Clip {
  const r = normRange(r0);
  const ms = metersOf(p);
  return {
    meters: ms.slice(r.from, r.to + 1),
    bars: p.staves.map((s) => s.voices.map((v) => structuredClone(v.bars.slice(r.from, r.to + 1)))),
  };
}

/** Olayların (ve triolelerin) kimliklerini yeniler. */
function freshBar(b: Bar): Bar {
  const tup = new Map<string, string>();
  return {
    events: b.events.map((e): MusicEvent => {
      const r = { ...structuredClone(e), id: newId(e.kind === 'note' ? 'n' : 'r') };
      if (e.tuplet) {
        if (!tup.has(e.tuplet.id)) tup.set(e.tuplet.id, newId('t'));
        r.tuplet = { ...e.tuplet, id: tup.get(e.tuplet.id)! };
      }
      return r;
    }),
  };
}

function withMeasures(p: Project, count: number): Project {
  if (p.measures.length >= count) return p;
  const measures = [...p.measures];
  const endWasLast = measures[measures.length - 1]?.right === 'end';
  if (endWasLast) measures[measures.length - 1] = { ...measures[measures.length - 1], right: 'single' };
  while (measures.length < count) measures.push(newMeasureMeta());
  if (endWasLast) measures[measures.length - 1] = { ...measures[measures.length - 1], right: 'end' };
  const last = meterAt(p, p.measures.length - 1);
  return {
    ...p,
    measures,
    staves: p.staves.map((s) => ({ ...s, voices: s.voices.map((v) => ({ ...v, bars: [...v.bars, ...Array.from({ length: count - v.bars.length }, () => emptyBar(last))] })) })),
  };
}

/**
 * `at` ölçüsünden başlayarak panoyu yazar (üzerine). Gerekirse sona ölçü eklenir.
 * Usulü farklı ölçüye yapıştırılamaz (hata iletisi Türkçe).
 */
export function pasteMeasures(p0: Project, at: number, clip: Clip): Project {
  const n = clip.meters.length;
  if (!n) return p0;
  let p = withMeasures(p0, at + n);
  const ms = metersOf(p);
  for (let k = 0; k < n; k++)
    if (!sameMeter(ms[at + k], clip.meters[k])) throw new Error(`${at + k + 1}. ölçünün usulü farklı; bu ölçülere yapıştırılamaz`);
  p = {
    ...p,
    staves: p.staves.map((s, si) => ({
      ...s,
      voices: s.voices.map((v, vi) => {
        const src = clip.bars[si]?.[vi];
        if (!src) {
          // Panoda bu ses yok: ikinci ses boşaltılır, ilk ses korunur.
          if (vi === 0) return v;
          return { ...v, bars: v.bars.map((b, i) => (i >= at && i < at + n ? emptyBar(ms[i]) : b)) };
        }
        return { ...v, bars: v.bars.map((b, i) => (i >= at && i < at + n ? freshBar(src[i - at]) : b)) };
      }),
    })),
  };
  return p;
}

/** Seçili ölçüleri boşaltır (eslerle doldurur). */
export function clearMeasures(p: Project, r0: Range): Project {
  const r = normRange(r0);
  const ms = metersOf(p);
  return {
    ...p,
    staves: p.staves.map((s) => ({ ...s, voices: s.voices.map((v) => ({ ...v, bars: v.bars.map((b, i) => (i >= r.from && i <= r.to ? emptyBar(ms[i]) : b)) })) })),
  };
}

/** Seçili ölçüleri siler (en az bir ölçü kalır). Silinen ölçüdeki usul/ton/tempo değişimi sonrakine geçer. */
export function deleteMeasures(p: Project, r0: Range): Project {
  const r = normRange(r0);
  const n = p.measures.length;
  if (r.from <= 0 && r.to >= n - 1) return clearMeasures(p, r);
  const removed = p.measures.slice(r.from, r.to + 1);
  const keep = (i: number) => i < r.from || i > r.to;
  let measures = p.measures.filter((_, i) => keep(i));
  // Silinen bölgedeki son değişim, ilk kalan ölçüye taşınır (yoksa sonraki ölçülerin usulü değişirdi).
  const carry: Partial<MeasureMeta> = {};
  for (const m of removed) {
    if (m.meter) carry.meter = m.meter;
    if (m.key) carry.key = m.key;
    if (m.tempo) carry.tempo = m.tempo;
  }
  if (r.from < measures.length) {
    const nx = measures[r.from];
    measures[r.from] = { ...nx, meter: nx.meter ?? carry.meter, key: nx.key ?? carry.key, tempo: nx.tempo ?? carry.tempo };
    for (const k of ['meter', 'key', 'tempo'] as const) if (measures[r.from][k] === undefined) delete measures[r.from][k];
  }
  if (r.to === n - 1 && removed.some((m) => m.right === 'end')) measures = measures.map((m, i) => (i === measures.length - 1 ? { ...m, right: 'end' } : m));
  const q: Project = {
    ...p,
    measures,
    staves: p.staves.map((s) => ({ ...s, voices: s.voices.map((v) => ({ ...v, bars: v.bars.filter((_, i) => keep(i)) })) })),
  };
  // İlk ölçüye taşınan değişim eserin kendi değeri olur.
  if (r.from === 0) {
    const m0 = q.measures[0];
    const r2: Project = { ...q, meter: m0.meter ?? q.meter, key: m0.key ?? q.key, tempo: m0.tempo ?? q.tempo };
    r2.measures = q.measures.map((m, i) => {
      if (i) return m;
      const c = { ...m };
      delete c.meter;
      delete c.key;
      delete c.tempo;
      return c;
    });
    return r2;
  }
  return q;
}

/** Seçimi hemen arkasına bir kez daha ekler. */
export function duplicateMeasures(p: Project, r0: Range): { project: Project; range: Range } {
  const r = normRange(r0);
  const clip = copyMeasures(p, r);
  const n = r.to - r.from + 1;
  const ms = metersOf(p);
  const at = r.to + 1;
  const measures = [...p.measures];
  const fresh = Array.from({ length: n }, () => newMeasureMeta());
  // Bitiş çizgisi en sonda kalsın.
  if (at === measures.length && measures[at - 1].right === 'end') {
    measures[at - 1] = { ...measures[at - 1], right: 'single' };
    fresh[n - 1].right = 'end';
  }
  // Kopyalar kendi usullerini taşır (seçimde usul değişimi varsa). Sonlarında usul yine ms[r.to] olur.
  clip.meters.forEach((m, k) => {
    const prev = k === 0 ? ms[r.to] : clip.meters[k - 1];
    if (!sameMeter(m, prev)) fresh[k].meter = m;
  });
  measures.splice(at, 0, ...fresh);
  const q: Project = {
    ...p,
    measures,
    staves: p.staves.map((s) => ({ ...s, voices: s.voices.map((v) => {
      const bars = [...v.bars];
      bars.splice(at, 0, ...clip.meters.map((m) => emptyBar(m)));
      return { ...v, bars };
    }) })),
  };
  return { project: pasteMeasures(q, at, clip), range: { from: at, to: at + n - 1 } };
}

/** Pano: sayfa yenilense de kalsın (aynı cihazda eserler arası kopyalama). */
const KEY = 'nota-defteri:pano';
let memory: Clip | null = null;

export function setClipboard(c: Clip): void {
  memory = c;
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* depolama dolu: bellekte kalır */
  }
}

export function getClipboard(): Clip | null {
  if (memory) return memory;
  try {
    const s = localStorage.getItem(KEY);
    memory = s ? (JSON.parse(s) as Clip) : null;
  } catch {
    memory = null;
  }
  return memory;
}
