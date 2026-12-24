/**
 * Sesten nota "trafiği": tekrar eden bölümler bulunur, eser tek düze (açık) yazılmak yerine şu işaretlerle
 * kısaltılır:
 * - röpriz (‖: … :‖);
 * - 1. ve 2. dolap (volta);
 * - D.C. / D.S. (senyö 𝄋) al Fine;
 * - D.C. / D.S. al Coda (To Coda → 𝄌).
 *
 * Yöntem:
 * 1. Ölçüler birbirine benzerliklerine göre karşılaştırılır. Benzerlik notaların ölçü içi yeri ve perdesidir;
 *    küçük çeviri farkları (bir iki nota) tekrarı bozmaz.
 * 2. Uzak dönüşler (D.C./D.S.) aday olarak çıkarılır.
 * 3. Kalan bölümde röpriz ve dolaplar dinamik programlamayla en az ölçüye yerleştirilir.
 * 4. Her aday uygulamanın kendi çalma sırasıyla (`measureOrder`) açılır. Açık yazımla ölçü ölçü aynı
 *    sırayı vermeyen aday kullanılmaz. Böylece çalınan müzik değişmez, yalnız yazım kısalır.
 *
 * Tekrarın ikinci geçişindeki ölçüler yazılmaz; ilk geçiş yazılır.
 */
import { eventTicks } from '../model/duration';
import { fixTies } from '../model/edit';
import { midi } from '../model/pitch';
import type { Barline, Jump, MeasureMeta, Project } from '../model/types';
import { measureOrder } from '../play/timeline';

export interface RoadmapInfo {
  /** Açık yazımdaki ölçü sayısı */
  played: number;
  /** Trafikli yazımdaki ölçü sayısı */
  written: number;
  /** Röpriz sayısı (dolaplılar dahil) */
  repeats: number;
  /** 1. ve 2. dolaplı röpriz sayısı */
  voltas: number;
  jump?: Jump;
  /** "2 röpriz · 1. ve 2. dolap · D.S. al Fine" */
  summary: string;
}

/** Ölçülerin "aynı" sayılması: ilk ve son ölçü en az bu kadar benzer olmalı. */
const STRONG = 0.8;
/** Aradaki ölçüler en az bu kadar benzer olmalı (bir iki çeviri farkı)… */
const WEAK = 0.62;
/** …ve bölümün ortalaması en az bu kadar. */
const MEAN = 0.85;
/** Röprizin, dolabın ve yönlendirmenin "maliyeti" (ölçü cinsinden): az kazanç için işaret konmaz. */
const P_REP = 0.6;
const P_VOLTA = 1.1;
const P_FINE = 1.5;
const P_CODA = 2.2;
/** En kısa röpriz bölümü ve en kısa D.C./D.S. dönüşü (ölçü). */
const MIN_REP = 2;
const MIN_RETURN = 4;
/** En uzun dolap (ölçü). */
const MAX_ENDING = 4;

type Seg =
  | { kind: 'plain'; i: number }
  | { kind: 'rep'; i: number; L: number }
  | { kind: 'volta'; i: number; L: number; E1: number; E2: number };

interface Written {
  src: number;
  left?: 'repeat-start';
  right?: Barline;
  ending?: number;
  sign?: 'segno' | 'coda';
  jump?: Jump;
}

/** Ölçünün izi: (porte, ölçü içi yer, perde) → ağırlık. Esler yer olarak, daha az ağırlıkla sayılır. */
function barTokens(p: Project, m: number): Map<string, number> {
  const out = new Map<string, number>();
  const add = (k: string, w: number) => out.set(k, (out.get(k) ?? 0) + w);
  p.staves.forEach((st, si) => {
    for (const v of st.voices) {
      const bar = v.bars[m];
      if (!bar) continue;
      let at = 0;
      for (const e of bar.events) {
        if (e.kind === 'note') for (const pc of e.pitches) add(`${si}|${at}|${midi(pc)}`, 1);
        else add(`${si}|${at}|r`, 0.3);
        at += eventTicks(e);
      }
    }
  });
  return out;
}

function similarity(a: Map<string, number>, b: Map<string, number>): number {
  let sa = 0;
  let sb = 0;
  let common = 0;
  for (const [k, w] of a) {
    sa += w;
    const x = b.get(k);
    if (x !== undefined) common += Math.min(w, x);
  }
  for (const w of b.values()) sb += w;
  if (sa + sb === 0) return 1;
  return (2 * common) / (sa + sb);
}

class Matcher {
  readonly n: number;
  private sim: Float32Array;
  /** Köşegen boyunca art arda "zayıf da olsa benzer" ölçü sayısı */
  private run: Int32Array;
  /** Köşegen boyunca benzerlik toplamı (sondan) */
  private acc: Float64Array;
  private notes: Int32Array;

  constructor(p: Project) {
    const n = p.measures.length;
    this.n = n;
    const toks = Array.from({ length: n }, (_, m) => barTokens(p, m));
    this.notes = new Int32Array(n + 1);
    for (let m = n - 1; m >= 0; m--) this.notes[m] = this.notes[m + 1] + ([...toks[m].keys()].some((k) => !k.endsWith('|r')) ? 1 : 0);
    this.sim = new Float32Array(n * n);
    for (let i = 0; i < n; i++) {
      this.sim[i * n + i] = 1;
      for (let j = i + 1; j < n; j++) this.sim[i * n + j] = this.sim[j * n + i] = similarity(toks[i], toks[j]);
    }
    this.run = new Int32Array((n + 1) * (n + 1));
    this.acc = new Float64Array((n + 1) * (n + 1));
    const N1 = n + 1;
    for (let i = n - 1; i >= 0; i--)
      for (let j = n - 1; j >= 0; j--) {
        const s = this.sim[i * n + j];
        this.acc[i * N1 + j] = s + this.acc[(i + 1) * N1 + j + 1];
        this.run[i * N1 + j] = s >= WEAK ? 1 + this.run[(i + 1) * N1 + j + 1] : 0;
      }
  }

  s(i: number, j: number): number {
    return this.sim[i * this.n + j];
  }

  runAt(i: number, j: number): number {
    return this.run[i * (this.n + 1) + j];
  }

  /** i'den başlayan L ölçü, j'den başlayan L ölçüyle aynı bölüm mü? */
  same(i: number, j: number, L: number): boolean {
    if (L < 1 || i + L > this.n || j + L > this.n) return false;
    if (this.runAt(i, j) < L) return false;
    if (this.s(i, j) < STRONG || this.s(i + L - 1, j + L - 1) < STRONG) return false;
    const N1 = this.n + 1;
    const mean = (this.acc[i * N1 + j] - this.acc[(i + L) * N1 + j + L]) / L;
    if (mean < MEAN) return false;
    // Esli ölçülerin tekrarı röpriz sayılmaz: bölümün en az yarısında nota olmalı.
    return 2 * (this.notes[i] - this.notes[i + L]) >= L;
  }
}

/**
 * [a, b) aralığını en az yazılı ölçüyle örten röpriz/dolap dizilimi. `forbid` aralığına değen röpriz
 * kurulmaz (D.C./D.S. dönüşünde tekrarlar yapılmadığından o bölüm açık kalmalı).
 */
function planRepeats(mt: Matcher, a: number, b: number, forbid?: [number, number]): { segs: Seg[]; cost: number } {
  const len = b - a;
  const best = new Float64Array(len + 1).fill(Infinity);
  const how: (Seg | null)[] = new Array(len + 1).fill(null);
  best[0] = 0;
  const hits = (x: number, y: number) => !!forbid && x < forbid[1] && y > forbid[0];
  const relax = (k: number, c: number, seg: Seg) => {
    // Eşitlikte daha uzun bölümü (daha az işaret) yeğle: küçük bir pay.
    if (c < best[k] - 1e-9) {
      best[k] = c;
      how[k] = seg;
    }
  };
  for (let k = 0; k < len; k++) {
    if (best[k] === Infinity) continue;
    const i = a + k;
    relax(k + 1, best[k] + 1, { kind: 'plain', i });
    for (let L = MIN_REP; i + 2 * L <= b; L++) {
      if (!hits(i, i + 2 * L) && mt.same(i, i + L, L)) relax(k + 2 * L, best[k] + L + P_REP - L * 1e-4, { kind: 'rep', i, L });
      for (let E1 = 1; E1 <= Math.min(MAX_ENDING, L); E1++) {
        const j = i + L + E1;
        if (j + L + 1 > b) break;
        // İkinci geçişin dolabı ilkinden farklı olmalı (yoksa röpriz daha uzundur).
        if (mt.s(i + L, j + L) >= STRONG || !mt.same(i, j, L)) continue;
        const E2 = Math.min(E1, b - (j + L));
        if (hits(i, j + L + E2)) continue;
        relax(k + 2 * L + E1 + E2, best[k] + L + E1 + E2 + P_VOLTA - L * 1e-4, { kind: 'volta', i, L, E1, E2 });
      }
    }
  }
  const segs: Seg[] = [];
  for (let k = len; k > 0; ) {
    const sg = how[k]!;
    segs.push(sg);
    k -= sg.kind === 'plain' ? 1 : sg.kind === 'rep' ? 2 * sg.L : 2 * sg.L + sg.E1 + sg.E2;
  }
  segs.reverse();
  return { segs, cost: best[len] };
}

/** Röpriz/dolap dizilimini yazılı ölçülere çevirir. `at` ham ölçünün yazılı karşılığını kaydeder. */
function writeSegs(segs: Seg[], out: Written[], at: Map<number, number>): void {
  const startRepeat = () => {
    const prev = out[out.length - 1];
    if (prev && (prev.right === 'repeat-end' || prev.right === 'repeat-both')) prev.right = 'repeat-both';
    else if (out.length > 0) return 'repeat-start' as const;
    return undefined;
  };
  const put = (src: number, w: Omit<Written, 'src'> = {}) => {
    at.set(src, out.length);
    out.push({ src, ...w });
  };
  for (const sg of segs) {
    if (sg.kind === 'plain') {
      put(sg.i);
      continue;
    }
    const left = startRepeat();
    for (let k = 0; k < sg.L; k++) put(sg.i + k, k === 0 && left ? { left } : {});
    if (sg.kind === 'rep') {
      out[out.length - 1].right = 'repeat-end';
      for (let k = 0; k < sg.L; k++) at.set(sg.i + sg.L + k, at.get(sg.i + k)!);
      continue;
    }
    for (let k = 0; k < sg.E1; k++) put(sg.i + sg.L + k, { ending: 1 });
    out[out.length - 1].right = 'repeat-end';
    const j = sg.i + sg.L + sg.E1;
    for (let k = 0; k < sg.L; k++) at.set(j + k, at.get(sg.i + k)!);
    for (let k = 0; k < sg.E2; k++) put(j + sg.L + k, { ending: 2 });
  }
}

function build(p: Project, ws: Written[]): Project {
  const measures: MeasureMeta[] = ws.map((w) => {
    const m: MeasureMeta = { id: p.measures[w.src].id, right: w.right ?? 'single' };
    if (w.left) m.left = w.left;
    if (w.ending) m.ending = w.ending;
    if (w.sign) m.sign = w.sign;
    if (w.jump) m.jump = w.jump;
    return m;
  });
  const last = measures[measures.length - 1];
  if (last.right === 'single' || last.right === 'double') last.right = 'end';
  return fixTies({
    ...p,
    measures,
    staves: p.staves.map((st) => ({ ...st, voices: st.voices.map((v) => ({ ...v, bars: ws.map((w) => v.bars[w.src]) })) })),
  });
}

/** Kısaltılmış eser çalındığında açık yazımla ölçü ölçü aynı mı? */
function verify(mt: Matcher, ws: Written[], q: Project): boolean {
  const order = measureOrder(q);
  if (order.length !== mt.n) return false;
  return order.every((w, k) => {
    const src = ws[w].src;
    return src === k || mt.s(src, k) >= WEAK;
  });
}

interface Plan {
  ws: Written[];
  cost: number;
  jump?: Jump;
  repeats: number;
  voltas: number;
}

function countSegs(segs: Seg[]): { repeats: number; voltas: number } {
  return { repeats: segs.filter((s) => s.kind !== 'plain').length, voltas: segs.filter((s) => s.kind === 'volta').length };
}

interface Return {
  s: number;
  t: number;
  len: number;
  coda: boolean;
  gain: number;
}

/** Uzak dönüş adayları: t'den başlayan bölüm, daha önce s'den başlayan bölümün tekrarı. */
function returnCandidates(mt: Matcher, limit = 12): Return[] {
  const n = mt.n;
  const out: Return[] = [];
  for (let s = 0; s < n; s++)
    for (let t = s + MIN_RETURN + 2; t < n; t++) {
      const r = Math.min(mt.runAt(s, t), t - s - 2);
      if (r < MIN_RETURN) continue;
      if (r >= n - t) {
        const len = n - t;
        if (mt.same(s, t, len)) out.push({ s, t, len, coda: false, gain: len - P_FINE });
        continue;
      }
      for (let len = r; len >= MIN_RETURN; len--)
        if (mt.same(s, t, len)) {
          out.push({ s, t, len, coda: true, gain: len - P_CODA });
          break;
        }
    }
  out.sort((x, y) => y.gain - x.gain);
  return out.slice(0, limit);
}

function planWithReturn(mt: Matcher, p: Project, r: Return, forbid: boolean): Plan | null {
  const body = planRepeats(mt, 0, r.t, forbid ? [r.s, r.s + r.len] : undefined);
  const coda = r.coda ? planRepeats(mt, r.t + r.len, mt.n) : { segs: [], cost: 0 };
  const ws: Written[] = [];
  const at = new Map<number, number>();
  writeSegs(body.segs, ws, at);
  const bodyEnd = ws.length - 1;
  writeSegs(coda.segs, ws, at);
  const first = at.get(r.s);
  const stop = at.get(r.s + r.len - 1);
  if (first === undefined || stop === undefined || stop < first || stop >= bodyEnd || ws[bodyEnd].jump || ws[stop].jump) return null;
  const ds = first > 0;
  const jump: Jump = ds ? (r.coda ? 'ds-coda' : 'ds-fine') : r.coda ? 'dc-coda' : 'dc-fine';
  if (ds) ws[first].sign = 'segno';
  ws[bodyEnd].jump = jump;
  if (r.coda) {
    ws[stop].jump = 'to-coda';
    ws[bodyEnd + 1].sign = 'coda';
    if ((ws[bodyEnd].right ?? 'single') === 'single') ws[bodyEnd].right = 'double';
  } else {
    ws[stop].jump = 'fine';
    if ((ws[stop].right ?? 'single') === 'single') ws[stop].right = 'end';
  }
  const q = build(p, ws);
  if (!verify(mt, ws, q)) return null;
  const c1 = countSegs(body.segs);
  const c2 = countSegs(coda.segs);
  return {
    ws,
    cost: body.cost + coda.cost + (r.coda ? P_CODA : P_FINE),
    jump,
    repeats: c1.repeats + c2.repeats,
    voltas: c1.voltas + c2.voltas,
  };
}

const JUMP_TEXT: Partial<Record<Jump, string>> = {
  'dc-fine': 'D.C. al Fine',
  'dc-coda': 'D.C. al Coda',
  'ds-fine': 'D.S. (senyö) al Fine',
  'ds-coda': 'D.S. (senyö) al Coda',
};

/**
 * Esere trafik uygular. Kazanç yoksa (tekrar bulunmazsa) eser olduğu gibi döner, bilgi `null` olur.
 * Esere önceden konmuş işaretler varsa dokunulmaz.
 */
export function applyRoadmap(p: Project): { project: Project; info: RoadmapInfo | null } {
  const n = p.measures.length;
  if (n < 2 * MIN_REP + 1 || p.measures.some((m) => m.left || m.ending || m.sign || m.jump || (m.right !== 'single' && m.right !== 'end')))
    return { project: p, info: null };
  const mt = new Matcher(p);
  const plans: Plan[] = [];
  const plain = planRepeats(mt, 0, n);
  {
    const ws: Written[] = [];
    writeSegs(plain.segs, ws, new Map());
    if (verify(mt, ws, build(p, ws))) plans.push({ ws, cost: plain.cost, ...countSegs(plain.segs) });
  }
  for (const r of returnCandidates(mt))
    for (const forbid of [false, true]) {
      const pl = planWithReturn(mt, p, r, forbid);
      if (pl) plans.push(pl);
    }
  plans.sort((a, b) => a.cost - b.cost);
  const best = plans[0];
  if (!best || best.ws.length >= n) return { project: p, info: null };
  const parts: string[] = [];
  if (best.repeats) parts.push(`${best.repeats} röpriz`);
  if (best.voltas) parts.push(best.voltas === 1 ? '1. ve 2. dolap' : `${best.voltas} yerde 1. ve 2. dolap`);
  if (best.jump) parts.push(JUMP_TEXT[best.jump]!);
  return {
    project: build(p, best.ws),
    info: { played: n, written: best.ws.length, repeats: best.repeats, voltas: best.voltas, jump: best.jump, summary: parts.join(' · ') },
  };
}
