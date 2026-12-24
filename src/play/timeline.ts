/** Çalma için zaman çizelgesi: tekrarlar açılır, bağlı notalar birleşir, akorlar ve vuruşlar eklenir. */
import { chordMidi } from '../model/chords';
import { keysOf, metersOf, sameMeter, tempoAt } from '../model/changes';
import { eventTicks, groupBoundaries, measureTicks, TICKS_PER_QUARTER } from '../model/duration';
import type { Pos } from '../model/edit';
import { midiFloat } from '../model/pitch';
import type { Dynamic, Jump, Meter, MusicEvent, NoteEvent, Project } from '../model/types';

/** Dinamiklerin vuruş gücü (0–1). */
const DYN_LEVEL: Partial<Record<Dynamic, number>> = { pp: 0.32, p: 0.45, mp: 0.58, mf: 0.7, f: 0.83, ff: 0.95 };

export interface Sound {
  /** Başlangıç ve süre (tick). */
  at: number;
  len: number;
  midi: number[];
  velocity: number;
  /** Bağlı (legato) çalınır: sonraki notaya kesintisiz geçer. */
  legato?: boolean;
  /** Glissando: süre boyunca bu perdelere kayar. */
  glideTo?: number[];
}

export interface Mark {
  at: number;
  id: string;
  bar: number;
}

export interface Beat {
  at: number;
  strong: boolean;
  /** Usul vuruşu (yoksa metronom tıkı). */
  stroke?: Stroke;
}

export interface TempoPoint {
  at: number;
  bpm: number;
}

export interface Timeline {
  notes: Sound[];
  chords: Sound[];
  marks: Mark[];
  beats: Beat[];
  /** Ön sayma vuruşları (negatif değil; çalma bunları önce çalar). */
  countIn: Beat[];
  countInLen: number;
  total: number;
  /** Tempo noktaları (çalma sırasıyla, tick). İlki 0'da. */
  tempos: TempoPoint[];
}

/**
 * Ölçülerin çalınma sırası.
 * - Tekrar sonu bir kez geri döner (tekrar başına ya da önceki tekrar sonundan sonrasına, yoksa başa).
 * - Volta: n. geçişte yalnız "n." son çalınır.
 * - D.C. başa, D.S. segno'ya döner (yönlendirme ölçüsü çalındıktan sonra); dönüşte tekrarlar yapılmaz, son volta çalınır.
 * - "al Fine": dönüşte Fine ölçüsünde biter (düz D.C./D.S. de Fine varsa orada biter).
 * - "al Coda": dönüşte To Coda ölçüsünden sonra Coda işaretli ölçüye atlar.
 */
export function measureOrder(p: Project): number[] {
  const ms = p.measures;
  const n = ms.length;
  const order: number[] = [];
  const taken = new Set<number>();
  // Her volta grubunun en büyük numarası (dönüşte o çalınır).
  const lastEnding = new Map<number, number>();
  for (let i = 0; i < n; ) {
    if (!ms[i].ending) {
      i++;
      continue;
    }
    let j = i;
    let max = 0;
    while (j < n && ms[j].ending) max = Math.max(max, ms[j++].ending!);
    for (let k = i; k < j; k++) lastEnding.set(k, max);
    i = j;
  }
  const repeatStart = (i: number) => {
    for (let k = i; k >= 0; k--) {
      if (ms[k].left === 'repeat-start') return k;
      if (k < i && (ms[k].right === 'repeat-end' || ms[k].right === 'repeat-both')) return k + 1;
    }
    return 0;
  };
  let pass = 1;
  let jumped: Jump | null = null;
  let i = 0;
  let guard = n * 20 + 10;
  while (i < n && guard-- > 0) {
    const m = ms[i];
    if (m.ending) {
      const want = jumped ? lastEnding.get(i)! : pass;
      if (m.ending !== want) {
        i++;
        continue;
      }
    } else if (i > 0 && ms[i - 1].ending) pass = 1; // volta grubu bitti
    order.push(i);
    if (jumped && m.jump === 'fine') break;
    if (jumped && m.jump === 'to-coda' && jumped.endsWith('coda')) {
      const coda = ms.findIndex((x, k) => k > i && x.sign === 'coda');
      if (coda < 0) break;
      i = coda;
      continue;
    }
    const rep = m.right === 'repeat-end' || m.right === 'repeat-both';
    if (rep && !jumped && !taken.has(i)) {
      taken.add(i);
      pass++;
      i = repeatStart(i);
      continue;
    }
    if (rep && !m.ending) pass = 1;
    if (!jumped && m.jump && m.jump !== 'fine' && m.jump !== 'to-coda') {
      jumped = m.jump;
      if (jumped.startsWith('ds')) {
        const seg = ms.findIndex((x) => x.sign === 'segno');
        i = seg < 0 ? 0 : seg;
      } else i = 0;
      continue;
    }
    i++;
  }
  return order;
}

/** Usul vuruşu: düm (kalın), tek (ince), ke (hafif ince). Boş: vurulmaz. */
export type Stroke = 'düm' | 'tek' | 'ke' | '';

/** Usulün vuruşları (tick, ölçü içi) ve güçlü olanlar. `usul` verilirse grup başlarına düm/tek yazılır. */
export function beatsOf(p: Project | Meter, usul?: Stroke[]): Beat[] {
  const m = 'meter' in p ? p.meter : p;
  let out: Beat[];
  if (m.unit >= 8 && m.groups.length > 1) {
    out = [{ at: 0, strong: true }];
    for (const b of groupBoundaries(m).slice(0, -1)) out.push({ at: b, strong: false });
  } else {
    const step = (TICKS_PER_QUARTER * 4) / m.unit;
    out = Array.from({ length: m.count }, (_, i) => ({ at: i * step, strong: i === 0 }));
  }
  if (usul && usul.length === out.length) return out.map((b, i) => ({ ...b, stroke: usul[i] })).filter((b) => b.stroke !== '');
  return out;
}

/** Usul kalıbı yoksa önerilen: ilk vuruş düm, ötekiler tek. */
export function defaultUsul(m: Meter): Stroke[] {
  return beatsOf(m).map((_, i) => (i === 0 ? 'düm' : 'tek'));
}

export interface TimelineOptions {
  from?: Pos;
  countIn?: boolean;
  /** Susturulan porteler (çalışma: kendi partini çalarken). */
  mute?: number[];
  /** Bu ölçüde (dahil) dur: A–B döngüsü için. */
  until?: number;
}

/** Üst komşu perde (tril/grupetto için): tondaki bir üst basamak. */
function neighbor(midi: number, up: boolean, fifths: number): number {
  const pcs = [0, 2, 4, 5, 7, 9, 11].map((x) => (((x + 7 * fifths) % 12) + 12) % 12).sort((a, b) => a - b);
  for (let d = 1; d <= 2; d++) {
    const c = midi + (up ? d : -d);
    if (pcs.includes(((Math.round(c) % 12) + 12) % 12)) return c;
  }
  return midi + (up ? 2 : -2);
}

const GRACE = 60; // süsleme ve süsleme notalarının çalınan süresi (otuz ikilik)

export function buildTimeline(p: Project, opts: TimelineOptions = {}): Timeline {
  const meters = metersOf(p);
  const keys = keysOf(p);
  let order = measureOrder(p);
  let skip = 0;
  if (opts.from) {
    const idx = order.indexOf(opts.from.bar);
    if (idx > 0) order = order.slice(idx);
    skip = opts.from.tick;
  }
  if (opts.until !== undefined) {
    const end = order.indexOf(opts.until);
    if (end >= 0) order = order.slice(0, end + 1);
  }
  const mute = new Set(opts.mute ?? []);
  // Çalma sırasındaki her ölçünün başlangıcı (tick, `skip` düşülmüş).
  const startOf: number[] = [];
  let acc = -skip;
  for (const bi of order) {
    startOf.push(acc);
    acc += measureTicks(meters[bi]);
  }
  const endTick = acc;
  const notes: Sound[] = [];
  const chords: Sound[] = [];
  const marks: Mark[] = [];
  const beats: Beat[] = [];
  // Fermata: notanın süresi iki katına çıkar, sonrası kayar. [a, a+l) aralığı iki kat uzar.
  const fermatas = new Map<number, number>();
  const walk = (fn: (e: MusicEvent, at: number, len: number, bi: number, staff: number, voice: number, inBar: number) => void) =>
    p.staves.forEach((st, si) =>
      st.voices.forEach((v, vi) =>
        order.forEach((bi, k) => {
          const base = startOf[k];
          let t = 0;
          for (const e of v.bars[bi]?.events ?? []) {
            const len = eventTicks(e);
            const at = base + t;
            const inBar = t;
            t += len;
            if (at >= 0) fn(e, at, len, bi, si, vi, inBar);
          }
        }),
      ),
    );
  walk((e, at, len) => {
    if (e.artic?.includes('ferm')) fermatas.set(at, Math.max(fermatas.get(at) ?? 0, len));
  });
  const fs = [...fermatas];
  const f = (t: number) => t + fs.reduce((a, [s0, l]) => a + Math.min(Math.max(t - s0, 0), l), 0);

  const tempos: TempoPoint[] = [];
  order.forEach((bi, k) => {
    const base = startOf[k];
    // Usul kalıbı eserin ana usulüne yazılır; usulü değişen ölçülerde düz metronom.
    const usul = p.usul && sameMeter(meters[bi], p.meter) ? p.usul : undefined;
    for (const b of beatsOf(meters[bi], usul)) if (base + b.at >= 0) beats.push({ ...b, at: f(base + b.at) });
    const t = k === 0 ? tempoAt(p, bi) : p.measures[bi].tempo;
    if (t) tempos.push({ at: Math.max(0, f(base)), bpm: t });
  });
  if (!tempos.length) tempos.push({ at: 0, bpm: p.tempo });

  let lastChord: Sound | null = null;
  let open: Sound | null = null;
  let level = 0.7;
  let cur = '';
  let pizz = false;
  let legato = false;
  /** Açık çatal: başladığı yerdeki gürlük ve kapsadığı notalar. */
  let hp: { kind: 'cresc' | 'dim'; from: number; level: number } | null = null;
  let glideFrom: Sound | null = null;
  const closeHairpin = (target?: number) => {
    if (!hp) return;
    const to = target ?? Math.max(0.3, Math.min(0.97, hp.level + (hp.kind === 'cresc' ? 0.18 : -0.18)));
    const span = notes.slice(hp.from);
    span.forEach((n, i) => (n.velocity = Math.max(0.2, Math.min(1, n.velocity + ((to - hp!.level) * (i + 1)) / (span.length + 1)))));
    if (target === undefined) level = to;
    hp = null;
  };
  walk((e, at, len, bi, si, vi, inBar) => {
    const id = `${si}:${vi}`;
    if (id !== cur) {
      cur = id;
      open = null;
      level = 0.7;
      pizz = false;
      legato = false;
      hp = null;
      glideFrom = null;
    }
    const at2 = f(at);
    const len2 = f(at + len) - at2;
    if (si === 0 && vi === 0 && e.chord) {
      const ms = chordMidi(e.chord);
      if (ms.length) {
        if (lastChord) lastChord.len = at2 - lastChord.at;
        lastChord = { at: at2, len: 0, midi: ms, velocity: 0.35 };
        chords.push(lastChord);
      }
    }
    if (si === 0 && vi === 0) marks.push({ at: at2, id: e.id, bar: bi });
    if (e.text) {
      const t = e.text.toLowerCase();
      if (t.includes('pizz')) pizz = true;
      if (t.includes('arco')) pizz = false;
    }
    if (e.slur === 'start') legato = true;
    let accent = 0;
    if (e.dyn) {
      const l = DYN_LEVEL[e.dyn];
      if (hp && l !== undefined) closeHairpin(l);
      if (l !== undefined) level = l;
      else if (e.dyn === 'cresc') level = Math.min(0.95, level + 0.12);
      else if (e.dyn === 'dim') level = Math.max(0.32, level - 0.12);
      else if (e.dyn === 'sfz') accent = 0.3;
      else if (e.dyn === 'fp') {
        accent = Math.max(0, 0.83 - level);
        level = 0.45;
      }
    }
    if (e.hairpin === 'stop') closeHairpin();
    if (e.hairpin === 'cresc' || e.hairpin === 'dim') {
      closeHairpin();
      hp = { kind: e.hairpin, from: notes.length, level };
    }
    const muted = mute.has(si);
    if (e.kind === 'rest') {
      open = null;
      if (e.slur === 'stop') legato = false;
      return;
    }
    const n = e as NoteEvent;
    const ms = n.pitches.map(midiFloat);
    if (glideFrom) {
      (glideFrom as Sound).glideTo = ms;
      glideFrom = null;
    }
    const held = open as Sound | null;
    if (held && held.midi.join() === ms.join()) held.len += len2;
    else if (!muted) {
      const strong = beatsOf(meters[bi]).some((b) => b.strong && b.at === inBar);
      if (n.artic?.includes('acc')) accent += 0.15;
      if (n.artic?.includes('marc')) accent += 0.22;
      const velocity = Math.min(1, level + (strong ? 0.13 : 0) + accent);
      let start = at2;
      let rest = len2;
      // Süsleme notaları vuruşta, asıl notadan çalarak (her biri otuz ikilik ya da daha kısa).
      const gs = n.graces ?? [];
      if (gs.length) {
        const g = Math.min(GRACE, Math.floor(len2 / (gs.length + 1)));
        gs.forEach((gr, k) => notes.push({ at: start + k * g, len: g, midi: gr.pitches.map(midiFloat), velocity: velocity * 0.85 }));
        start += g * gs.length;
        rest -= g * gs.length;
      }
      const fifths = keys[bi].fifths;
      const top = ms[ms.length - 1];
      const orn = n.ornament;
      if (orn === 'tr' || n.trem) {
        // Tril: asıl ve üst komşu sırayla; tremolo: aynı perde tekrar. Son vuruş asıl notada.
        const step = Math.min(GRACE, rest);
        const alt = orn === 'tr' ? [...ms.slice(0, -1), neighbor(top, true, fifths)] : ms;
        for (let t = 0, k = 0; t < rest; t += step, k++) notes.push({ at: start + t, len: Math.min(step, rest - t), midi: k % 2 && orn === 'tr' ? alt : ms, velocity: k ? velocity * 0.9 : velocity });
        open = null;
        if (n.slur === 'stop') legato = false;
        return;
      }
      if (orn === 'mord' && rest > GRACE * 2) {
        notes.push({ at: start, len: GRACE / 2, midi: ms, velocity });
        notes.push({ at: start + GRACE / 2, len: GRACE / 2, midi: [...ms.slice(0, -1), neighbor(top, false, fifths)], velocity: velocity * 0.9 });
        start += GRACE;
        rest -= GRACE;
      }
      if (orn === 'turn' && rest > GRACE * 4) {
        const q = Math.min(GRACE, rest / 5);
        [neighbor(top, true, fifths), top, neighbor(top, false, fifths)].forEach((m, k) =>
          notes.push({ at: start + k * q, len: q, midi: [...ms.slice(0, -1), m], velocity: velocity * 0.9 }),
        );
        start += q * 3;
        rest -= q * 3;
      }
      // Staccato yarı süre (en az 60 tick), pizz. kısa; tenuto ve legato tam süre.
      let l = rest;
      if (n.artic?.includes('stacc') && !n.tieNext) l = Math.max(60, rest * 0.5);
      if (pizz && !n.tieNext) l = Math.min(rest, 240);
      open = { at: start, len: l, midi: ms, velocity, ...(legato || n.artic?.includes('ten') ? { legato: true } : {}) };
      notes.push(open);
      if (n.gliss) glideFrom = open;
    } else open = null;
    if (!n.tieNext) open = null;
    if (n.slur === 'stop') legato = false;
  });
  closeHairpin();
  notes.sort((a, b) => a.at - b.at);
  const total = f(endTick);
  const lc = lastChord as Sound | null;
  if (lc) lc.len = total - lc.at;
  const first = order[0] ?? 0;
  const countIn = opts.countIn ? beatsOf(meters[first]).map((b) => ({ ...b })) : [];
  return { notes, chords, marks, beats, countIn, countInLen: opts.countIn ? measureTicks(meters[first]) : 0, total, tempos };
}

/**
 * Tick → saniye dönüştürücü (tempo değişimleri dahil). `speed`: çalışma hızı çarpanı (0,5 = yarı hız).
 * Ön sayma, ilk tempoyla negatif zamanda çalınır.
 */
export function clockOf(tl: Pick<Timeline, 'tempos'>, speed = 1): (tick: number) => number {
  const pts = [...tl.tempos].sort((a, b) => a.at - b.at);
  const secs: number[] = [];
  let acc = 0;
  pts.forEach((pt, i) => {
    secs.push(acc);
    const next = pts[i + 1];
    if (next) acc += ((next.at - pt.at) / TICKS_PER_QUARTER) * (60 / (pt.bpm * speed));
  });
  return (tick: number) => {
    let i = pts.length - 1;
    while (i > 0 && pts[i].at > tick) i--;
    return secs[i] + ((tick - pts[i].at) / TICKS_PER_QUARTER) * (60 / (pts[i].bpm * speed));
  };
}

/** Tick → saniye (tempo: dörtlük başına vuruş). */
export const ticksToSec = (ticks: number, tempo: number) => (ticks / TICKS_PER_QUARTER) * (60 / tempo);
