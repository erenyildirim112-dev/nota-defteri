/**
 * Çok sesli kayıttan (yaylı grubu, koro, oda müziği…) partisyon: tüm duyulan sesler partilere ayrılır.
 *
 * 1. Temizlik: harmonik hayaletleri (bir notanın oktavı/onikilisi olarak görünen zayıf sesler) ve
 *    uzun notanın vibrato yüzünden bölünmüş parçaları işaretlenir.
 * 2. Ritim: tüm partilerin girişleri kümelenir (aynı anda başlayan sesler tek giriş). Küresel Viterbi her
 *    girişe (ölçü içi konum, yerel tempo) atar; güçlü girişler (çok ses, bas) güçlü zamana oturur — ölçü başı
 *    ve eserin başlangıcı böyle bulunur. Zayıf ve ritme uymayan girişler atlanabilir (bölünme parçaları).
 *    Bütün notalar aynı zaman→ızgara eşlemesiyle yerleşir: partiler birbirine göre kaymaz.
 * 3. Partiler: parti sayısı çok sesliliğin yaygın değerinden; her an yeni başlayan sesler, perde sırası
 *    korunarak (üst parti üstte), sürekliliği en iyi olan partiye dağıtılır. Her partinin kendi ses alanı
 *    (evi) vardır: bir nota başka oktavdaki partiye atlamaz, oktav sıçraması olmaz.
 */
import { measureTicks, splitSpan, TICKS_PER_QUARTER } from '../model/duration';
import { note, rest } from '../model/factory';
import type { Clef, KeySig, Meter, MusicEvent } from '../model/types';
import { detectKey, spellMidi } from './key';
import type { RawNote } from './notes';
import type { PolyNote } from './poly';
import { beatUnits, complexity, estimateTempo, gridUnit, phaseOf, weakness } from './rhythm';

export type EnsembleKind = 'strings' | 'ensemble';

/** Izgaraya yerleşmiş nota (ızgara birimi). */
export interface QNote {
  at: number;
  end: number;
  midi: number;
  amp: number;
  /** Daha pes, daha güçlü bir sesin üst harmoniği olabilir (oktav, on ikili, iki oktav) */
  ghost?: boolean;
  /** Önceden belli parti (bkz. PolyNote.part) */
  part?: number;
}

interface Prep extends PolyNote {
  frag: boolean;
  bass: boolean;
  ghost: boolean;
  cl: number;
}

interface Cluster {
  t: number;
  w: number;
  /** Uzun seslerin ağırlığı: Σ güç·√süre (bölünme parçaları birleşik sayılır) — uzun sesler güçlü zamanda başlar */
  long: number;
  members: number[];
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 60;
};

const samePart = (a: PolyNote, b: PolyNote) => (a.part ?? 0) === (b.part ?? 0);

const overlapOf = (a: { on: number; off: number }, b: { on: number; off: number }) => Math.max(0, Math.min(a.off, b.off) - Math.max(a.on, b.on));

/** Harmonik hayalet: temel sesin oktavı/onikilisi/iki oktavı, ondan bu oran kadar zayıf (ve kendisi zayıf). */
const GHOST = 0.45;

/** Kısa, aralık dışı ve harmonik hayalet notaları ayıklar. */
export function cleanPoly(raw: PolyNote[]): PolyNote[] {
  const ns = raw.filter((n) => n.off - n.on >= 0.09 && n.midi >= 28 && n.midi <= 103).sort((a, b) => a.on - b.on);
  return ns.filter((n) => {
    for (const m of ns) {
      if (m.on > n.off) break;
      if (m === n) continue;
      const iv = n.midi - m.midi;
      if (iv !== 12 && iv !== 19 && iv !== 24) continue;
      if (Math.abs(n.on - m.on) < 0.1 && overlapOf(n, m) >= 0.7 * (n.off - n.on) && n.amp < GHOST * m.amp && n.amp < 0.4) return false;
    }
    return true;
  });
}

/** Ortalama eş zamanlı ses sayısı (ses olan anlarda). Tek ezgi ≈ 1, dörtlü ≈ 3–4. */
export function polyphony(notes: PolyNote[]): number {
  const ev: [number, number][] = [];
  for (const n of notes) ev.push([n.on, 1], [n.off, -1]);
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0;
  let last = 0;
  let area = 0;
  let time = 0;
  for (const [t, d] of ev) {
    if (cur > 0) {
      area += cur * (t - last);
      time += t - last;
    }
    cur += d;
    last = t;
  }
  return time > 0 ? area / time : 0;
}

export function prepare(notes: PolyNote[]): { ns: Prep[]; clusters: Cluster[] } {
  const ns: Prep[] = notes.map((n) => ({ ...n, frag: false, bass: false, ghost: false, cl: -1 })).sort((a, b) => a.on - b.on || b.midi - a.midi);
  for (let i = 0; i < ns.length; i++) {
    const n = ns[i];
    // Aynı perdenin hemen bitişinde başlıyorsa: uzun notanın bölünmüş parçası olabilir.
    for (let j = i - 1; j >= 0 && n.on - ns[j].on < 30; j--) {
      const p = ns[j];
      if (p.midi === n.midi && samePart(p, n) && p.on < n.on && n.on - p.off <= 0.05 && n.on - p.off >= -0.03) {
        n.frag = true;
        break;
      }
    }
    // Bas: başlangıcından hemen sonra kendisinden pes çalan başka ses yok.
    const probe = n.on + 0.06;
    n.bass = !ns.some((m) => m !== n && m.on <= probe && m.off > probe && m.midi < n.midi);
    // Harmonik kuşkusu: altında, ondan önce başlamış belirgin biçimde güçlü bir temel ses var.
    n.ghost = ns.some((m) => {
      const iv = n.midi - m.midi;
      return (iv === 12 || iv === 19 || iv === 24) && samePart(m, n) && m.on <= n.on + 0.06 && n.amp < GHOST_SUS * m.amp && overlapOf(n, m) >= 0.5 * (n.off - n.on);
    });
  }
  // Bölünme zinciri: bir notanın, kendisine bitişik aynı perde parçalarıyla birlikte bittiği an.
  const chainEnd = new Float64Array(ns.length);
  const nextByMidi = new Map<number, number>();
  for (let i = ns.length - 1; i >= 0; i--) {
    const n = ns[i];
    chainEnd[i] = n.off;
    const k = voiceKey(n);
    const j = nextByMidi.get(k);
    if (j !== undefined && ns[j].frag && ns[j].on - n.off <= 0.05) chainEnd[i] = Math.max(n.off, chainEnd[j]);
    nextByMidi.set(k, i);
  }
  const clusters: Cluster[] = [];
  for (let i = 0; i < ns.length; i++) {
    const n = ns[i];
    const last = clusters[clusters.length - 1];
    // Tek bağlantılı kümeleme: art arda girişler 35 ms'den yakınsa aynı küme (en çok 90 ms yayılım).
    if (!last || n.on - ns[last.members[last.members.length - 1]].on > 0.035 || n.on - ns[last.members[0]].on > 0.09)
      clusters.push({ t: 0, w: 0, long: 0, members: [i] });
    else last.members.push(i);
  }
  clusters.forEach((c, ci) => {
    let sw = 0;
    let st = 0;
    for (const i of c.members) {
      const n = ns[i];
      n.cl = ci;
      const w = n.amp * (n.frag ? 0.08 : 1) * (n.bass && !n.frag ? 1.6 : 1);
      sw += w;
      st += w * n.on;
      c.w += w;
      if (!n.frag) c.long += n.amp * (n.bass ? 1.6 : 1) * Math.sqrt(Math.min(3, chainEnd[i] - n.on));
    }
    c.t = sw > 0 ? st / sw : ns[c.members[0]].on;
  });
  return { ns, clusters };
}

export interface OnsetTrack {
  /** Her kümenin ızgara konumu (atlananlar ara değerle), ilk küme 0 */
  pos: number[];
  anchored: boolean[];
  /** İlk kümenin ölçü içi konumu (ızgara birimi) */
  downbeat: number;
  cost: number;
  /** Bağlı girişler arası ortanca aralık (vuruş): yoğunluk önseli için */
  density: number;
  /** zaman (s) → ızgara konumu */
  map: (t: number) => number;
}

const SKIP = 2.2;
/** Harmonik kuşkusu: altındaki temel sesin bu oranından zayıfsa (fazla ses olduğunda ilk o atılır). */
const GHOST_SUS = 0.6;
/** Önselden fazla parti için o kadar sesin birlikte duyulduğu sürenin en az payı. */
const PRIOR_SHARE = 0.4;
/** Uzun seslerin güçlü zamanda başlaması ağırlığı. */
const SAL = 0.25;
/** İlk girişin zayıf zamanda olma cezası (öncül ölçü yine mümkün). */
const FIRST = 0.4;
/** Bu ağırlıktan güçlü girişler atlanmaz. */
const SKIP_MAX = 1;
/** Işın araması: en iyiden bu kadar kötü durumlar sürdürülmez. */
const BEAM = 25;
/**
 * Aynı perdenin bitişik yeniden girişi (bölünme parçası mı, yeniden çekilen yay mı?): ritme bağlıysa ve
 * giriş olasılığı yüksekse ya da vuruşa düşüyor ve olasılık orta düzeydeyse ayrı nota sayılır
 * (eşlikteki "pam-pam" tekrarları); yoksa önceki notayla birleşir.
 */
const FRAG_ONSET = 0.65;
const BEAT_ONSET = 0.55;
/** Bu ağırlığın altındaki girişler yalnız bölünme parçası ya da çok zayıf sestir. */
const REAL_W = 0.25;
/** Bir girişten önce en çok kaç giriş atlanabilir (+1). */
const BACK = 5;

/**
 * Girişlerin küresel ritim çözümü (trackGrid'in çok sesli karşılığı): durum = (ölçü içi konum, yerel tempo);
 * bir giriş, önceki 1–3 girişten birinden gelebilir (aradakiler ağırlıkları kadar cezayla atlanır).
 */
export function trackOnsets(cl: Cluster[], bpm: number, unit: number, meter: Meter, endTime = 0, phase?: number): OnsetTrack {
  const n = cl.length;
  const flat = (t: number) => t;
  if (!n) return { pos: [], anchored: [], downbeat: 0, cost: 0, density: 0, map: flat };
  const M = Math.max(1, Math.round(measureTicks(meter) / unit));
  const weak = weakness(meter, unit);
  const upb = TICKS_PER_QUARTER / unit;
  const u0 = (60 / bpm) * (unit / TICKS_PER_QUARTER);
  const STEP = 0.015;
  const K = 20;
  const U = 2 * K + 1;
  const uArr = Float64Array.from({ length: U }, (_, j) => u0 * Math.exp((j - K) * STEP));
  const uOf = (j: number) => uArr[j];
  const S = M * U;
  // Süre karmaşıklığı ve senkop ağırlığı tablodan (iç döngü sıcak).
  const DMAX = 8 * M;
  const cx = Float64Array.from({ length: DMAX + 1 }, (_, d) => 0.5 * complexity(d, upb));
  const sq = Float64Array.from({ length: DMAX + 1 }, (_, d) => 0.35 * Math.sqrt(d / upb));
  // Ölçek: gerçek girişlerin (yalnız bölünme parçasından oluşmayan) ortanca ağırlığı.
  const ws = cl.map((c) => c.w).filter((w) => w >= REAL_W).sort((a, b) => a - b);
  const wMed = ws[ws.length >> 1] || 1;
  const strength = cl.map((c) => Math.min(3, Math.max(0.3, c.w / wMed)));
  const costs: Float64Array[] = [];
  const first = new Float64Array(S);
  // Uzun sesin başladığı konumun zayıflığı: ölçü başı 0, yarım ölçü/grup 0,35, vuruş 0,6, ara 1.
  const beatU = beatUnits(meter, unit);
  const weakL = weak.map((w, r) => (r === 0 ? 0 : w <= 0.1 ? 0.35 : r % beatU === 0 ? 0.6 : 1));
  const rootBeat = Float64Array.from(uArr, (u) => 1 / Math.sqrt(u * beatU));
  for (let r = 0; r < M; r++)
    for (let j = 0; j < U; j++)
      first[r * U + j] =
        phase === undefined
          ? FIRST * weak[r] * strength[0] + SAL * weakL[r] * cl[0].long * rootBeat[j] + 0.01 * (j - K) ** 2
          : r === phase % M
            ? 0.01 * (j - K) ** 2
            : Infinity;
  costs.push(first);
  const backS = new Int32Array(n * S).fill(-1);
  const backD = new Int16Array(n * S);
  const backB = new Int8Array(n * S);
  for (let k = 1; k < n; k++) {
    const next = new Float64Array(S).fill(Infinity);
    const lk = cl[k].long;
    let skipCost = 0;
    for (let b = 1; b <= BACK && k - b >= 0; b++) {
      if (b > 1) {
        // Yalnız zayıf girişler atlanabilir (gerçek bir akor atlanmaz): arama da böylece küçülür.
        // Güçlü bir giriş yalnız aynı akorun bölünmüş parçasıysa (bu girişe çok yakınsa) atlanabilir.
        if (cl[k - b + 1].w >= SKIP_MAX && cl[k].t - cl[k - b + 1].t > 0.12) break;
        skipCost += SKIP * cl[k - b + 1].w;
      }
      const prev = costs[k - b];
      let floor = Infinity;
      for (let q = 0; q < S; q++) if (prev[q] < floor) floor = prev[q];
      const limit = floor + BEAM;
      const obs = cl[k].t - cl[k - b].t;
      const sigma = 0.035 + 0.05 * obs;
      for (let r = 0; r < M; r++)
        for (let j = 0; j < U; j++) {
          const c0 = prev[r * U + j];
          if (!(c0 <= limit)) continue;
          for (let j2 = Math.max(0, j - 2); j2 <= Math.min(U - 1, j + 2); j2++) {
            const u = uOf(j2);
            const ct = c0 + skipCost + 0.7 * (j2 - j) ** 2 + 0.004 * (j2 - K) ** 2;
            const x = obs / u;
            for (let d = Math.max(1, Math.floor(x) - 1); d <= Math.ceil(x) + 1; d++) {
              const e = (obs - d * u) / sigma;
              const r2 = (r + d) % M;
              const dd = d <= DMAX ? d : DMAX;
              const c = ct + 0.5 * e * e + 0.6 * weak[r2] * strength[k] + SAL * weakL[r2] * lk * rootBeat[j2] + cx[dd] + weak[r] * sq[dd];
              const s2 = r2 * U + j2;
              if (c < next[s2]) {
                next[s2] = c;
                backS[k * S + s2] = r * U + j;
                backD[k * S + s2] = d;
                backB[k * S + s2] = b;
              }
            }
          }
        }
    }
    costs.push(next);
    if (k > BACK) costs[k - BACK - 1] = costs[k - BACK - 1].subarray(0, 0) as Float64Array; // bellek: yalnız son BACK gerekir
  }
  // Son: son birkaç kümeden biri (sonrakiler atlanır). Bütün seslerin bittiği an (en yakın vuruşa) bir
  // ölçü çizgisine denk geliyorsa ödül: eserler genellikle tam ölçüyle biter.
  const beat = beatUnits(meter, unit);
  let best = -1;
  let bestK = n - 1;
  let bestC = Infinity;
  let tail = 0;
  for (let k = n - 1; k >= Math.max(0, n - BACK); k--) {
    if (k < n - 1) tail += SKIP * cl[k + 1].w;
    const cs = costs[k];
    for (let s = 0; s < S; s++) {
      if (!(cs[s] < Infinity)) continue;
      const r = Math.floor(s / U);
      const dl = Math.max(1, (endTime - cl[k].t) / uOf(s % U));
      const end = r + Math.max(1, Math.round(dl / beat)) * beat;
      const c = cs[s] + tail - (end % M === 0 ? 1.2 : 0);
      if (c < bestC) {
        bestC = c;
        best = s;
        bestK = k;
      }
    }
  }
  // Geri izleme
  const anchors: { k: number; s: number; d: number }[] = [];
  let k = bestK;
  let s = best;
  while (k > 0) {
    const d = backD[k * S + s];
    const b = backB[k * S + s];
    anchors.push({ k, s, d });
    s = backS[k * S + s];
    k -= b;
  }
  anchors.push({ k: 0, s, d: 0 });
  anchors.reverse();
  const ap: { t: number; pos: number; u: number }[] = [];
  let pos = 0;
  for (const a of anchors) {
    pos += a.d;
    ap.push({ t: cl[a.k].t, pos, u: uOf(a.s % U) });
  }
  const map = (t: number): number => {
    if (t <= ap[0].t) return (t - ap[0].t) / ap[0].u;
    const L = ap[ap.length - 1];
    if (t >= L.t) return L.pos + (t - L.t) / L.u;
    let lo = 0;
    let hi = ap.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (ap[mid].t <= t) lo = mid;
      else hi = mid;
    }
    const A = ap[lo];
    const B = ap[hi];
    return A.pos + ((t - A.t) / (B.t - A.t)) * (B.pos - A.pos);
  };
  const anchored = new Array<boolean>(n).fill(false);
  const posOf = new Array<number>(n);
  anchors.forEach((a, i) => {
    anchored[a.k] = true;
    posOf[a.k] = ap[i].pos;
  });
  const fine = Math.max(1, Math.round(120 / unit));
  for (let i = 0; i < n; i++) if (!anchored[i]) posOf[i] = snapFine(map(cl[i].t), fine);
  // Yoğunluk: güçlü bağlı girişler arası ortanca aralık (vuruş).
  const strongAt: number[] = [];
  anchors.forEach((a, i) => {
    if (strength[a.k] >= 0.5) strongAt.push(ap[i].pos);
  });
  const iois = strongAt
    .slice(1)
    .map((p, i) => (p - strongAt[i]) / beat)
    .sort((a, b) => a - b);
  const density = iois.length ? iois[iois.length >> 1] : 1;
  return { pos: posOf, anchored, downbeat: Math.floor(anchors[0].s / U), cost: bestC / n, density, map };
}

/** Otomatik tempo: tahmin ile yarısı/iki katı ritim çözümüyle karşılaştırılır (bkz. chooseTempo). */
export function chooseOnsetTempo(cl: Cluster[], unit: number, meter: Meter, endTime: number, phase?: number): { bpm: number; track: OnsetTrack } {
  const pseudo: RawNote[] = cl.filter((c) => c.w >= REAL_W).map((c) => ({ on: c.t, off: c.t + 0.1, midi: 60, cents: 0 }));
  const base = estimateTempo(pseudo, Math.max(unit, 120));
  let best: { bpm: number; track: OnsetTrack; score: number } | null = null;
  for (const f of [1, 2, 0.5]) {
    const bpm = Math.round(base * f * 2) / 2;
    if (bpm < 40 || bpm > 220) continue;
    const track = trackOnsets(cl, bpm, unit, meter, endTime, phase);
    // Yoğunluk önseli: girişler arası en yaygın aralık çoğunlukla vuruş ya da yarım vuruştur. Bütün girişleri
    // iki vuruşta bir olan yazım (dörtlüklerin ikilik görünmesi, iki kat tempo) seyrektir.
    const dens = Math.log2(track.density);
    const score = track.cost + 0.35 * Math.log2(bpm / 100) ** 2 + (f === 1 ? 0 : 0.08) + 0.4 * (Math.max(0, dens) ** 2 + Math.max(0, -2 - dens) ** 2);
    if (!best || score < best.score) best = { bpm, track, score };
  }
  return best!;
}

/** Notaları ızgaraya yerleştirir; ritme oturmayan bölünme parçalarını önceki notayla birleştirir. */
/**
 * 32'lik ızgarada konum: on altılık çizgisine yuvarlanır; ancak 32'lik ara noktaya çok yakınsa (±`tol` birim) orada kalır.
 * Yankı ve yay girişinin gecikmesi notaları bir 32'lik geç düşürmesin. `fine` = on altılık başına birim.
 */
function snapFine(x: number, fine: number, tol = 0.1): number {
  if (fine <= 1) return Math.round(x);
  const odd = Math.round(x);
  if (odd % fine !== 0 && Math.abs(x - odd) < tol) return odd;
  return Math.round(x / fine) * fine;
}

/** Aynı partide aynı perde (bölünme parçası birleştirme anahtarı). */
const voiceKey = (n: PolyNote) => (n.part ?? 0) * 128 + n.midi;

function quantize(ns: Prep[], cl: Cluster[], tr: OnsetTrack, beat: number, fine: number): QNote[] {
  const out: (QNote & { src: Prep })[] = [];
  const lastOf = new Map<number, QNote & { src: Prep }>();
  for (const n of ns) {
    const at = tr.pos[n.cl];
    const end = Math.max(at + 1, snapFine(tr.map(n.off), fine, 0));
    const prev = lastOf.get(voiceKey(n));
    // Bölünme parçası: ritme bağlanmamışsa ya da girişi belirsizse (yeniden yay çekişi değil) birleştirilir.
    const onBeat = (((at + tr.downbeat) % beat) + beat) % beat === 0;
    const keep = tr.anchored[n.cl] && (n.onset >= FRAG_ONSET || (onBeat && n.onset >= BEAT_ONSET));
    if (n.frag && prev && !keep && prev.end >= at - 1) {
      prev.end = Math.max(prev.end, end);
      continue;
    }
    const q = { at, end, midi: n.midi, amp: n.amp, ghost: n.ghost, src: n, ...(n.part !== undefined ? { part: n.part } : {}) };
    out.push(q);
    lastOf.set(voiceKey(n), q);
  }
  void cl;
  return out.map(({ src: _src, ...q }) => q);
}

/**
 * Parti sayısı: çok sesliliğin yaygın (%85'lik) değeri, 1–6. Önsel verilirse (yaylı grubu: 4) ondan
 * fazlası ancak o kadar ses sürenin önemli bir bölümünde birlikte duyuluyorsa seçilir: harmonik
 * hayaletleri ve yankı kuyrukları ara sıra fazladan bir ses gibi görünür.
 */
export function partCount(qs: QNote[], prior = 0): number {
  if (!qs.length) return 1;
  const T = Math.max(...qs.map((q) => q.end));
  const cnt = new Int16Array(T + 1);
  // Bırakılan sesin kuyruğu (yankı, yay kalkışı) sayılmasın: her nota bir birim kısa sayılır.
  for (const q of qs) for (let t = Math.max(0, q.at); t < Math.max(q.at + 1, q.end - 1); t++) cnt[t]++;
  const vals = Array.from(cnt).filter((c) => c > 0).sort((a, b) => a - b);
  if (!vals.length) return 1;
  let K = Math.max(1, Math.min(6, vals[Math.floor(vals.length * 0.85)]));
  while (prior && K > prior && vals.filter((v) => v >= K).length < PRIOR_SHARE * vals.length) K--;
  return K;
}

/**
 * Partilere ayırma. Her giriş anında yeni sesler (tizden pese) partilere sırayla dağıtılır (dinamik
 * programlama): perde sürekliliği, partinin ses alanı, çakışma ve parti geçişi cezalarıyla. Fazla ses
 * çift ses (akor) olur ya da (zayıf hayaletse) atılır.
 */
export function assignParts(qs: QNote[], K: number): QNote[][] {
  const parts: QNote[][] = Array.from({ length: K }, () => []);
  if (!qs.length) return parts;
  // Evler: süreye göre ağırlıklı perde dağılımının K eşit dilimi (tizden pese).
  const byPitch = [...qs].sort((a, b) => b.midi - a.midi);
  const total = byPitch.reduce((s, q) => s + (q.end - q.at), 0);
  const home: number[] = [];
  for (let v = 0; v < K; v++) {
    const target = ((v + 0.5) / K) * total;
    let acc = 0;
    let pick = byPitch[byPitch.length - 1].midi;
    for (const q of byPitch) {
      acc += q.end - q.at;
      if (acc >= target) {
        pick = q.midi;
        break;
      }
    }
    home.push(pick);
  }
  const ref = home.slice();
  const busyEnd = new Array<number>(K).fill(-1e9);
  const curMidi = new Array<number>(K).fill(NaN);
  const lastEnd = new Array<number>(K).fill(-1e9);
  const groups = new Map<number, QNote[]>();
  for (const q of qs) {
    const g = groups.get(q.at);
    if (g) {
      const same = g.find((x) => x.midi === q.midi);
      if (same) {
        same.end = Math.max(same.end, q.end);
        same.ghost = same.ghost && q.ghost;
      } else g.push(q);
    } else groups.set(q.at, [q]);
  }
  const CHORD = 3;
  for (const at of [...groups.keys()].sort((a, b) => a - b)) {
    const g = groups.get(at)!.sort((a, b) => b.midi - a.midi);
    const m = g.length;
    // Uzun süre susan partinin referansı evine yaklaşır.
    for (let v = 0; v < K; v++) if (at - lastEnd[v] > 32) ref[v] = (ref[v] + home[v]) / 2;
    const c = g.map((a) =>
      Array.from({ length: K }, (_, v) => {
        let x = 0.3 * Math.abs(a.midi - ref[v]) + 0.5 * Math.max(0, Math.abs(a.midi - home[v]) - 9);
        const ov = busyEnd[v] - a.at;
        if (ov > 0) x += ov <= 2 ? 0.8 : 5 + 0.1 * ov;
        for (let w = 0; w < K; w++) {
          if (w === v || !(busyEnd[w] > a.at + 1)) continue;
          if (w < v && curMidi[w] < a.midi) x += 2.5;
          if (w > v && curMidi[w] > a.midi) x += 2.5;
        }
        return x;
      }),
    );
    const W = K + 1;
    const dp = new Float64Array((m + 1) * W).fill(Infinity);
    const bk = new Int8Array((m + 1) * W); // 0 atla, 1 ata, 2 akor, 3 at
    dp[0] = 0;
    const relax = (i: number, v: number, val: number, how: number) => {
      if (val < dp[i * W + v]) {
        dp[i * W + v] = val;
        bk[i * W + v] = how;
      }
    };
    for (let i = 0; i <= m; i++)
      for (let v = 0; v <= K; v++) {
        const cur = dp[i * W + v];
        if (cur === Infinity) continue;
        if (v < K) relax(i, v + 1, cur, 0);
        if (i < m) {
          relax(i + 1, v, cur + (g[i].ghost ? 1 + 2 * g[i].amp : 6 + 4 * g[i].amp), 3);
          if (v < K) {
            relax(i + 1, v + 1, cur + c[i][v], 1);
            relax(i + 1, v, cur + c[i][v] + CHORD, 2);
          }
        }
      }
    let v = 0;
    for (let x = 1; x <= K; x++) if (dp[m * W + x] < dp[m * W + v]) v = x;
    const pick = new Array<number>(m).fill(-1);
    let i = m;
    while (i > 0 || v > 0) {
      const how = bk[i * W + v];
      if (how === 0) v--;
      else if (how === 1) {
        pick[i - 1] = v - 1;
        i--;
        v--;
      } else if (how === 2) {
        pick[i - 1] = v;
        i--;
      } else i--;
    }
    const placed = new Map<number, number[]>();
    g.forEach((a, k) => {
      const p = pick[k];
      if (p < 0) return;
      parts[p].push({ ...a });
      placed.set(p, [...(placed.get(p) ?? []), a.midi]);
      busyEnd[p] = Math.max(busyEnd[p] > a.at ? a.at : busyEnd[p], a.end);
      lastEnd[p] = Math.max(lastEnd[p], a.end);
    });
    for (const [p, ms] of placed) {
      curMidi[p] = ms.reduce((s, x) => s + x, 0) / ms.length;
      ref[p] = curMidi[p];
      busyEnd[p] = Math.max(...g.filter((_, k) => pick[k] === p).map((a) => a.end));
    }
  }
  return parts;
}

export interface PartInfo {
  name: string;
  clef: Clef;
  median: number;
}

/**
 * Parti adları ve anahtarları. Yaylılarda dizilişe göre (tizden pese) alışılmış kadro, ses alanıyla
 * denetlenerek: dörtlü → Keman I, Keman II, Viyola, Viyolonsel; beşli → + Kontrbas …
 */
export function partLabels(parts: QNote[][], kind: EnsembleKind): PartInfo[] {
  const meds = parts.map((p) => {
    const s = p.map((q) => q.midi).sort((a, b) => a - b);
    return s.length ? s[s.length >> 1] : 60;
  });
  if (kind !== 'strings') return meds.map((m, i) => ({ name: `${i + 1}. parti`, clef: m >= 58 ? 'G' : 'F', median: m }));
  const K = meds.length;
  const low = meds[K - 1];
  const TEMPLATES: Record<number, string[]> = {
    1: [meds[0] >= 64 ? 'Keman' : meds[0] >= 55 ? 'Viyola' : 'Viyolonsel'],
    2: low < 55 ? ['Keman', 'Viyolonsel'] : ['Keman', 'Keman'],
    3: low < 55 ? (meds[1] >= 66 ? ['Keman', 'Keman', 'Viyolonsel'] : ['Keman', 'Viyola', 'Viyolonsel']) : ['Keman', 'Keman', 'Viyola'],
    4: low < 55 ? ['Keman', 'Keman', 'Viyola', 'Viyolonsel'] : ['Keman', 'Keman', 'Keman', 'Viyola'],
    5: low < 45 ? ['Keman', 'Keman', 'Viyola', 'Viyolonsel', 'Kontrbas'] : ['Keman', 'Keman', 'Viyola', 'Viyola', 'Viyolonsel'],
    6: ['Keman', 'Keman', 'Viyola', 'Viyola', 'Viyolonsel', low < 45 ? 'Kontrbas' : 'Viyolonsel'],
  };
  // Ses alanı denetimi: kemanın ortancası viyolonsel bölgesinde olamaz vb.
  const cls = (TEMPLATES[K] ?? TEMPLATES[6]).map((c, i) => {
    const m = meds[i];
    if (m < 50 && (c === 'Keman' || c === 'Viyola')) return 'Viyolonsel';
    if (m >= 70 && (c === 'Viyolonsel' || c === 'Kontrbas' || c === 'Viyola')) return 'Keman';
    return c;
  });
  const clefOf: Record<string, Clef> = { Keman: 'G', Viyola: 'C', Viyolonsel: 'F', Kontrbas: 'F' };
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  return cls.map((c, i) => {
    const same = cls.filter((x) => x === c).length;
    const nth = cls.slice(0, i).filter((x) => x === c).length;
    return { name: same > 1 ? `${c} ${roman[nth]}` : c, clef: clefOf[c], median: meds[i] };
  });
}

export interface EnsembleOptions {
  bpm: number | null;
  tempoFactor: number;
  downbeatShift: number;
  meter: Meter;
  minNote: 32 | 16 | 8;
  key: KeySig | null;
  parts: number | null;
  kind: EnsembleKind;
  /**
   * Partiler önceden belli (sunucuda ayrılmış parçalar: vokal, bas…): notaların `part` alanı bu
   * dizinin sırasıdır; parti sayısı ve dağıtım kestirilmez.
   */
  fixed?: FixedPart[];
  /** Akor sembolleri (saniye, kayıtla hizalı): en üst partiye, vuruşa oturtularak yazılır. */
  chords?: { on: number; symbol: string }[];
  /** Otomatik tempo yerine bu öneri (ör. sunucunun vuruş izleyicisinin bulduğu tempo). */
  tempoHint?: number | null;
}

export interface FixedPart {
  name: string;
  clef: Clef;
  /** Çalgı (model/calgi): transpoze edenler (bas gitar, tenor ses…) yazılı perdeyle gösterilir. */
  calgi?: string;
}

export interface EnsembleResult {
  bpm: number;
  autoBpm: number;
  key: KeySig;
  downbeat: number;
  /** Izgara birimi (tick): 32'lik 60, 16'lık 120, 8'lik 240 */
  unit: number;
  parts: (PartInfo & { calgi?: string; events: MusicEvent[]; notes: number })[];
  /** Bütün partilerin notaları (ızgara), test ve bilgi için */
  grid: { part: number; at: number; len: number; midi: number }[];
}

export function buildEnsemble(raw: PolyNote[], o: EnsembleOptions): EnsembleResult {
  const unit = gridUnit(o.minNote);
  const M = Math.round(measureTicks(o.meter) / unit);
  // Ölçü ilk girişle başlar; kaydırma ölçü çizgilerini on altılık adımlarla kaydırır (tempo değişmez).
  const phase = phaseOf(o.downbeatShift, unit, M);
  // Önceden belli partilerde harmonik ayıklama parti içinde yapılır (vokal, basın oktavı değildir).
  const clean = o.fixed ? o.fixed.flatMap((_, i) => cleanPoly(raw.filter((n) => (n.part ?? 0) === i))) : cleanPoly(raw);
  const { ns, clusters } = prepare(clean);
  // Bitiş: güçlü seslerin (bölünme parçası olmayan) en geç bittiği an.
  const endTime = ns.reduce((m, n) => (n.frag || n.amp < 0.35 ? m : Math.max(m, n.off)), 0);
  const hint = o.tempoHint && o.tempoHint >= 40 && o.tempoHint <= 220 ? Math.round(o.tempoHint * 2) / 2 : null;
  const auto = hint ? { bpm: hint, track: trackOnsets(clusters, hint, unit, o.meter, endTime, 0) } : chooseOnsetTempo(clusters, unit, o.meter, endTime, 0);
  const autoBpm = auto.bpm;
  const bpm = Math.round((o.bpm ?? autoBpm) * o.tempoFactor * 2) / 2;
  const track = bpm === autoBpm && phase === 0 ? auto.track : trackOnsets(clusters, bpm, unit, o.meter, endTime, phase);
  const qs = quantize(ns, clusters, track, beatUnits(o.meter, unit), Math.max(1, Math.round(120 / unit)));
  let parts: QNote[][];
  let labels: (PartInfo & { calgi?: string })[];
  if (o.fixed?.length) {
    // Parça içinde, altındaki güçlü sesle birlikte duyulan zayıf üst harmonikler (eşlikte sık) yazılmaz.
    parts = o.fixed.map((_, i) => qs.filter((q) => q.part === i && !q.ghost));
    labels = o.fixed.map((f, i) => ({ ...f, median: median(parts[i].map((q) => q.midi)) }));
  } else {
    const K = o.parts ?? partCount(qs, o.kind === 'strings' ? 4 : 0);
    parts = assignParts(qs, K);
    if (o.parts === null) parts = parts.filter((p) => p.length > 0);
    if (!parts.length) parts = [[]];
    labels = partLabels(parts, o.kind);
  }
  const key = o.key ?? detectKey(qs.map((q) => ({ midi: q.midi, len: q.end - q.at })));

  const step = beatUnits(o.meter, unit);
  const downbeat = track.downbeat;
  // Ayrılmış parçalarda (tek çalgı/ses) sonraki vuruştan hemen önce bırakılan nota, o vuruşa dek uzatılır.
  const legato = o.fixed?.length ? { maxGap: Math.max(1, Math.round(240 / unit)), beat: step, offset: track.downbeat } : undefined;
  const lines = parts.map((p) => partLine(p, legato));
  const lastEnd = Math.max(1, ...lines.flatMap((l) => l.map((x) => x.at + x.len)));
  let total = Math.ceil((lastEnd + downbeat) / M) * M;
  // Son seslerin yankısı ölçü çizgisini bir vuruştan az aşıyorsa (yeni giriş yoksa) son ölçü çizgisinde biter.
  const lastBar = total - M - downbeat;
  if (lastBar > 0 && lastEnd - lastBar <= step && !lines.some((l) => l.some((x) => x.at >= lastBar))) {
    for (const l of lines) for (const x of l) x.len = Math.min(x.len, lastBar - x.at);
    total -= M;
  }
  // Akorlar: kayıttaki zamanı ızgaraya, en yakın vuruşa; aynı akor art arda yazılmaz. Notalar ve esler
  // akor değişiminde bölünür (nota bağla sürer).
  const chordAt = new Map<number, string>();
  if (o.chords?.length) {
    let last = '';
    for (const c of [...o.chords].sort((a, b) => a.on - b.on)) {
      const at = Math.max(0, Math.round((track.map(c.on) + downbeat) / step) * step);
      if (at >= total || c.symbol === last) continue;
      chordAt.set(at, c.symbol);
      last = c.symbol;
    }
  }
  const cuts = [...chordAt.keys()].sort((a, b) => a - b);
  const grid: EnsembleResult['grid'] = [];
  const out = lines.map((line, pi) => {
    const events: MusicEvent[] = [];
    const withChords = pi === 0 && cuts.length > 0;
    const span = (start: number, len: number, midis: number[] | null) => {
      const bounds = [start, ...(withChords ? cuts.filter((c) => c > start && c < start + len) : []), start + len];
      for (let b = 0; b + 1 < bounds.length; b++) {
        const ticks = splitSpan(bounds[b] * unit, (bounds[b + 1] - bounds[b]) * unit);
        const chord = withChords ? chordAt.get(bounds[b]) : undefined;
        ticks.forEach((d, i) => {
          const extra = i === 0 && chord ? { chord } : {};
          if (!midis) events.push(rest(d, extra));
          else {
            const tie = i < ticks.length - 1 || b + 2 < bounds.length;
            events.push(
              note(
                midis.map((m) => spellMidi(m, key)),
                d,
                tie ? { ...extra, tieNext: true } : extra,
              ),
            );
          }
        });
      }
    };
    let pos = 0;
    for (const x of line) {
      const at = x.at + downbeat;
      if (at > pos) span(pos, at - pos, null);
      span(at, x.len, x.midis);
      for (const m of x.midis) grid.push({ part: pi, at: x.at, len: x.len, midi: m });
      pos = at + x.len;
    }
    if (pos < total) span(pos, total - pos, null);
    return { ...labels[pi], events, notes: line.length };
  });
  return { bpm, autoBpm, key, downbeat, unit, parts: out, grid };
}

/**
 * Bir partinin dizisi: aynı anda başlayanlar akor; çakışan önceki nota kısaltılır, tek birimlik boşluk notaya katılır.
 * `legato`: sonraki nota vuruş başındaysa ve boşluk en çok `maxGap` birim (ve notanın üçte biri) ise o da katılır:
 * çalgıcı notayı vuruştan biraz önce bırakmıştır (es yazılmaz).
 */
function partLine(p: QNote[], legato?: { maxGap: number; beat: number; offset: number }): { at: number; len: number; midis: number[] }[] {
  const by = new Map<number, QNote[]>();
  for (const q of p) {
    if (q.at < 0) continue;
    by.set(q.at, [...(by.get(q.at) ?? []), q]);
  }
  const line = [...by.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([at, qs]) => ({ at, len: Math.max(...qs.map((q) => q.end)) - at, midis: [...new Set(qs.map((q) => q.midi))].sort((a, b) => b - a) }));
  for (let i = 0; i + 1 < line.length; i++) {
    const nx = line[i + 1].at;
    const end = line[i].at + line[i].len;
    const gap = nx - end;
    const onBeat = legato && (((nx + legato.offset) % legato.beat) + legato.beat) % legato.beat === 0;
    if (end > nx || gap < 2 || (onBeat && gap <= legato.maxGap && gap * 3 <= line[i].len)) line[i].len = nx - line[i].at;
  }
  return line.filter((x) => x.len > 0);
}
