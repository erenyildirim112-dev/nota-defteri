/**
 * Öneriler: ezgiye uyan akorlar ve şarkıcının ses aralığına göre ton.
 * Akor önerisi tonun dizi akorlarını (I, ii, iii, IV, V, V7, vi) ölçüdeki notaların süresi ve vuruş
 * ağırlığıyla puanlar. Ton önerisi, ezginin en pes ve en tiz notası şarkıcının aralığına sığacak
 * transpozeleri sıralar.
 */
import { spellMidi } from '../audio/key';
import { keyAt } from './changes';
import { eventTicks } from './duration';
import { midi } from './pitch';
import { transposeKey } from './transpose';
import type { KeySig, NoteEvent, Project } from './types';

const ACC = (alter: number) => (alter > 0 ? '#'.repeat(alter) : alter < 0 ? 'b'.repeat(-alter) : '');

/** Kök perde sınıfı ve tona göre adlandırma (A, Bb, F#…). */
function rootName(pc: number, key: KeySig): string {
  const p = spellMidi(60 + pc, key);
  return `${p.step}${ACC(p.alter)}`;
}

interface ChordShape {
  degree: number; // dizide basamak (0 = I)
  quality: '' | 'm' | 'dim' | '7';
}

const MAJOR: ChordShape[] = [
  { degree: 0, quality: '' },
  { degree: 1, quality: 'm' },
  { degree: 2, quality: 'm' },
  { degree: 3, quality: '' },
  { degree: 4, quality: '' },
  { degree: 4, quality: '7' },
  { degree: 5, quality: 'm' },
];
const MINOR: ChordShape[] = [
  { degree: 0, quality: 'm' },
  { degree: 2, quality: '' },
  { degree: 3, quality: 'm' },
  { degree: 4, quality: '' }, // armonik minör: majör V
  { degree: 4, quality: '7' },
  { degree: 5, quality: '' },
  { degree: 6, quality: '' },
];
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
const INTERVALS: Record<ChordShape['quality'], number[]> = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], '7': [0, 4, 7, 10] };

export interface ChordSuggestion {
  symbol: string;
  score: number;
}

/** Ölçüdeki ezgiye (ya da yalnız `fromTick`ten sonrasına) uyan akorlar, en uygun önce. */
export function suggestChords(p: Project, bar: number, staff = 0, fromTick = 0, toTick = Infinity): ChordSuggestion[] {
  const key = keyAt(p, bar);
  const tonic = (((key.fifths * 7) % 12) + 12 + (key.mode === 'minor' ? 9 : 0)) % 12;
  const weights = new Array(12).fill(0);
  let t = 0;
  for (const e of p.staves[staff]?.voices[0].bars[bar]?.events ?? []) {
    const len = eventTicks(e);
    const at = t;
    t += len;
    if (e.kind !== 'note' || at + len <= fromTick || at >= toTick) continue;
    const strong = at % 960 === 0 ? 1.5 : at % 480 === 0 ? 1.15 : 1;
    for (const x of (e as NoteEvent).pitches) weights[((midi(x) % 12) + 12) % 12] += len * strong;
  }
  const total = weights.reduce((a, b) => a + b, 0);
  if (!total) return [];
  const shapes = key.mode === 'minor' ? MINOR : MAJOR;
  const scale = SCALE[key.mode];
  const out = shapes.map((s) => {
    const root = (tonic + scale[s.degree] + (key.mode === 'minor' && s.degree === 4 ? 0 : 0)) % 12;
    const pcs = INTERVALS[s.quality].map((i) => (root + i) % 12);
    const inChord = pcs.reduce((a, pc) => a + weights[pc], 0);
    // Kök ölçüdeyse küçük artı; tonik ve dominant küçük bir öncelik alır (müzikte sık).
    const bonus = (weights[root] ? 0.05 : 0) + (s.degree === 0 ? 0.04 : s.degree === 4 && s.quality === '' ? 0.03 : 0) - (s.quality === '7' ? 0.02 : 0);
    return { symbol: `${rootName(root, key)}${s.quality}`, score: inChord / total + bonus };
  });
  return out.sort((a, b) => b.score - a.score).filter((x, i, xs) => xs.findIndex((y) => y.symbol === x.symbol) === i);
}

/** Portedeki en pes ve en tiz nota (MIDI). Boşsa null. */
export function pitchRange(p: Project, staff = 0): { lo: number; hi: number } | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of p.staves[staff]?.voices ?? [])
    for (const b of v.bars)
      for (const e of b.events)
        if (e.kind === 'note')
          for (const x of e.pitches) {
            const m = midi(x);
            lo = Math.min(lo, m);
            hi = Math.max(hi, m);
          }
  return lo <= hi ? { lo, hi } : null;
}

export interface KeySuggestion {
  /** Yarım ton (−12…+12). */
  shift: number;
  key: KeySig;
  lo: number;
  hi: number;
  /** Aralığın kenarlarına kalan pay (yarım ton, küçük olan). Negatifse sığmıyor. */
  margin: number;
}

/** Ses aralığı hazır ayarları (konforlu aralık, MIDI). */
export const VOICES: { id: string; name: string; lo: number; hi: number }[] = [
  { id: 'soprano', name: 'Soprano', lo: 60, hi: 79 },
  { id: 'mezzo', name: 'Mezzo-soprano', lo: 57, hi: 76 },
  { id: 'alto', name: 'Alto (kadın pes)', lo: 53, hi: 72 },
  { id: 'tenor', name: 'Tenor', lo: 48, hi: 67 },
  { id: 'bariton', name: 'Bariton', lo: 45, hi: 64 },
  { id: 'bas', name: 'Bas', lo: 41, hi: 60 },
];

/** Ezgiyi şarkıcının aralığına sığdıran transpozeler, en ortalı olan önce. */
export function suggestKeys(p: Project, lo: number, hi: number, staff = 0): KeySuggestion[] {
  const r = pitchRange(p, staff);
  if (!r) return [];
  const out: KeySuggestion[] = [];
  for (let s = -12; s <= 12; s++) {
    const a = r.lo + s;
    const b = r.hi + s;
    out.push({ shift: s, key: transposeKey(p.key, s), lo: a, hi: b, margin: Math.min(a - lo, hi - b) });
  }
  // Sığanlar: pay büyük olan, sonra az kaydırma. Sığmıyorsa en az taşan.
  return out.sort((x, y) => (Math.sign(y.margin + 0.5) - Math.sign(x.margin + 0.5)) || y.margin - x.margin || Math.abs(x.shift) - Math.abs(y.shift));
}
