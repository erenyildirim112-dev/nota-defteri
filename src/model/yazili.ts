/**
 * Yazılı perde görünümü. Eser her zaman konser perdesiyle (duyulduğu gibi) saklanır; ekranda, PDF'de
 * ve partilerde her porte kendi çalgısının yazılı perdesiyle gösterilebilir. Görünümde yapılan
 * düzenleme `fromView` ile konser perdesine geri çevrilip saklanır.
 */
import { keyAt, keysOf } from './changes';
import { calgiById, staffRange, staffTranspose } from './calgi';
import { midi } from './pitch';
import { transposeKey, transposeProject, transposeStaff } from './transpose';
import type { Grace, KeySig, MusicEvent, NoteEvent, Pitch, Project, Staff } from './types';

export type PitchMode = 'konser' | 'yazili' | 'calgi';

export interface PitchView {
  /** konser: duyulduğu gibi (oktav çalgıları kendi oktavında); yazili: her porte kendi çalgısıyla; calgi: bütün eser tek çalgı için. */
  mode: PitchMode;
  /** mode = calgi: hangi çalgı. */
  calgi?: string;
  /** mode = calgi: oktav düzeltmesi (−2…+2). */
  octave?: number;
}

export const KONSER: PitchView = { mode: 'konser' };

/** Her portenin görünüm kaydırması (yarım ton). */
export function viewShifts(p: Project, v: PitchView): number[] {
  return p.staves.map((st) => {
    const t = staffTranspose(st);
    if (v.mode === 'yazili') return t;
    if (v.mode === 'calgi') return (calgiById(v.calgi)?.transpose ?? 0) + 12 * (v.octave ?? 0);
    // Konser perdesinde de oktav çalgıları (gitar, kontrbas, pikolo) kendi oktavında yazılır.
    return t % 12 === 0 ? t : 0;
  });
}

/** Eserde transpoze eden (oktav dışında kayan) porte var mı. */
export function hasTransposing(p: Project): boolean {
  return p.staves.some((st) => staffTranspose(st) % 12 !== 0);
}

/**
 * Görünümdeki her olayın konser perdesindeki aslı. Düzenlemede dokunulmayan notalar geri çevrilirken
 * yeniden hesaplanmaz, aslı alınır: uzak tonlarda eşses yazımı (Do → Si♯) her düzenlemede kaymaz.
 * Anahtar, görünüm olayı (ya da yayılarak kopyalandıysa perde dizisi); imza, içeriğin değişmediğini doğrular.
 */
interface Origin {
  pitches?: { sig: string; concert: Pitch[] };
  graces?: { sig: string; concert: Grace[] };
  chord?: { view: string; concert: string };
}
const ORIGIN = new WeakMap<object, Origin>();

function eachPair(a: Staff, b: Staff, fn: (x: MusicEvent, y: MusicEvent) => void) {
  a.voices.forEach((v, vi) => v.bars.forEach((bar, bi) => bar.events.forEach((e, ei) => {
    const o = b.voices[vi]?.bars[bi]?.events[ei];
    if (o) fn(e, o);
  })));
}

/** Görünüm projesi: kaydırılan portelere `shift` yazılır, perdeler o portenin yazılı tonuna göre yazılır. */
export function toView(p: Project, shifts: number[]): Project {
  if (!shifts.some(Boolean)) return p;
  return {
    ...p,
    staves: p.staves.map((st, i) => {
      if (!shifts[i]) return st;
      const view: Staff = { ...transposeStaff(p, st, shifts[i]), shift: shifts[i] };
      eachPair(view, st, (ve, ce) => {
        const o: Origin = {};
        if (ve.kind === 'note' && ce.kind === 'note') o.pitches = { sig: JSON.stringify(ve.pitches), concert: ce.pitches };
        if (ve.kind === 'note' && ce.kind === 'note' && ve.graces && ce.graces) o.graces = { sig: JSON.stringify(ve.graces), concert: ce.graces };
        if (ve.chord && ce.chord) o.chord = { view: ve.chord, concert: ce.chord };
        ORIGIN.set(ve, o);
        if (ve.kind === 'note') ORIGIN.set(ve.pitches, o);
      });
      return view;
    }),
  };
}

/** Görünümde düzenlenmiş eseri konser perdesine geri çevirir; `shift` alanı kaldırılır. */
export function fromView(v: Project): Project {
  if (!v.staves.some((s) => 'shift' in s)) return v;
  return {
    ...v,
    staves: v.staves.map((st) => {
      if (!('shift' in st)) return st;
      const { shift, ...rest } = st;
      if (!shift) return rest;
      const back = transposeStaff(v, rest, shift, true);
      // Dokunulmayan perdeler, süslemeler ve akorlar aslından.
      const out: Staff = { ...back, voices: back.voices.map((vo) => ({ ...vo, bars: vo.bars.map((b) => ({ ...b, events: [...b.events] })) })) };
      st.voices.forEach((vo, vi) =>
        vo.bars.forEach((b, bi) =>
          b.events.forEach((ve, ei) => {
            const o = ORIGIN.get(ve) ?? (ve.kind === 'note' ? ORIGIN.get(ve.pitches) : undefined);
            if (!o) return;
            const evs = out.voices[vi].bars[bi].events;
            let e = evs[ei];
            if (e.kind === 'note' && ve.kind === 'note') {
              if (o.pitches && JSON.stringify(ve.pitches) === o.pitches.sig) e = { ...e, pitches: o.pitches.concert };
              if (o.graces && ve.graces && JSON.stringify(ve.graces) === o.graces.sig) e = { ...e, graces: o.graces.concert } as NoteEvent;
            }
            if (o.chord && ve.chord === o.chord.view) e = { ...e, chord: o.chord.concert };
            evs[ei] = e;
          }),
        ),
      );
      return out;
    }),
  };
}

/** Portenin o ölçüdeki tonu (görünümde kaydırılmışsa yazılı ton). */
export function staffKeyAt(p: Project, staff: number, bar: number): KeySig {
  const k = keyAt(p, bar);
  const s = p.staves[staff]?.shift;
  return s ? transposeKey(k, s) : k;
}

/** Her portenin ölçü ölçü tonu. */
export function staffKeysOf(p: Project): KeySig[][] {
  const keys = keysOf(p);
  return p.staves.map((st) => (st.shift ? keys.map((k) => transposeKey(k, st.shift!)) : keys));
}

/** Çalgı için en uygun oktav: konser notalarının çoğu çalgının ses aralığına düşsün (önce 0, sonra yakın oktavlar). */
export function bestOctave(p: Project, calgi: string): number {
  const range = calgiById(calgi)?.range;
  if (!range) return 0;
  const ms = allMidi(p);
  if (!ms.length) return 0;
  let best = 0;
  let score = -1;
  for (const k of [0, -1, 1, -2, 2]) {
    const s = ms.filter((m) => m + 12 * k >= range[0] && m + 12 * k <= range[1]).length;
    if (s > score) {
      best = k;
      score = s;
    }
  }
  return best;
}

function allMidi(p: Project): number[] {
  return p.staves.flatMap((st) => st.voices.flatMap((v) => v.bars.flatMap((b) => b.events.flatMap((e) => (e.kind === 'note' ? e.pitches.map(midi) : [])))));
}

export interface RangeIssue {
  staff: number;
  bar: number;
  id: string;
  /** −1: çok pes, 1: çok tiz. */
  dir: -1 | 1;
}

/** Portenin çalgısının ses aralığı dışındaki notalar (konser perdesine göre). */
export function rangeIssues(p: Project): RangeIssue[] {
  const out: RangeIssue[] = [];
  p.staves.forEach((st: Staff, si) => {
    const r = staffRange(st);
    if (!r) return;
    st.voices.forEach((v) =>
      v.bars.forEach((b, bi) =>
        b.events.forEach((e) => {
          if (e.kind !== 'note') return;
          const ms = (e as NoteEvent).pitches.map(midi);
          if (ms.some((m) => m < r[0])) out.push({ staff: si, bar: bi, id: e.id, dir: -1 });
          else if (ms.some((m) => m > r[1])) out.push({ staff: si, bar: bi, id: e.id, dir: 1 });
        }),
      ),
    );
  });
  return out;
}

/**
 * Portenin çalgısını değiştirir. `keep = 'sounding'`: notalar duyulduğu gibi kalır (yalnız yazılı perde
 * değişir). `keep = 'written'`: kâğıttaki notalar aynı kalır (ör. saksafon partisinden yazılmış ezgi),
 * saklanan konser perdesi eski ve yeni aralığın farkı kadar kayar.
 */
export function setStaffCalgi(p: Project, staff: number, calgi: string, keep: 'sounding' | 'written' = 'sounding', transpose?: number): Project {
  const st = p.staves[staff];
  if (!st) return p;
  const before = staffTranspose(st);
  const next: Staff = { ...st };
  if (calgi && calgi !== 'konser') next.calgi = calgi;
  else delete next.calgi;
  if (calgi === 'ozel') next.transpose = Math.max(-24, Math.min(24, Math.round(transpose ?? st.transpose ?? 0)));
  else delete next.transpose;
  const c = calgiById(calgi);
  if (c && c.id !== 'konser' && c.id !== 'ozel') next.clef = c.clef;
  const after = staffTranspose(next);
  const r = { ...p, staves: p.staves.map((s, i) => (i === staff ? next : s)) };
  return keep === 'written' && before !== after ? keepWritten(r, staff, before - after) : r;
}

/**
 * Kâğıttaki (yazılı) notalar aynı kalsın: porte `delta` yarım ton kayar. Tek porteli eserde ton da
 * birlikte kayar (kâğıttaki ton yazılı tondu; konser tonu ondan çıkar).
 */
export function keepWritten(p: Project, staff: number, delta: number): Project {
  if (!delta) return p;
  if (p.staves.length === 1) return transposeProject(p, delta);
  return { ...p, staves: p.staves.map((s, i) => (i === staff ? transposeStaff(p, s, delta) : s)) };
}
