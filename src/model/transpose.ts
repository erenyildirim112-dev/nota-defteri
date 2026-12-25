/**
 * Transpoze: perde yazımını tona göre doğru yapar (Do majör +2 → Re majör; Fa♯ değil Sol♭ gibi hatalar olmaz).
 * Yeni ton, eşseslerden armatürü en az olanıdır (Re♭ / Do♯ arasında Re♭ = 5 bemol, Do♯ = 7 diyez → Re♭).
 */
import { AEU_ACCIDENTALS, diatonic, keyAlter, midi, STEPS } from './pitch';
import type { KeySig, MusicEvent, Pitch, Project, Staff, Step } from './types';

const STEP_SEMI: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Majör tonun (ya da minörün göreceli majörünün) beşliler çemberindeki yeri → tonik (harf, değiştirici). */
function tonic(k: KeySig): { step: Step; alter: number } {
  // Majör tonik: fifths × 7 yarım ton (mod 12), harf: fifths × 4 basamak (mod 7).
  const f = k.mode === 'major' ? k.fifths : k.fifths + 3; // minörün tonu: göreceli majörden 3 beşli yukarı (La = Do + 3)
  const step = STEPS[(((f * 4) % 7) + 7) % 7];
  const semi = (((f * 7) % 12) + 12) % 12;
  let alter = semi - STEP_SEMI[step];
  if (alter > 6) alter -= 12;
  if (alter < -6) alter += 12;
  return { step, alter };
}

/** Ton `semitones` kadar kayınca yeni ton (armatürü en az olan eşses). */
export function transposeKey(k: KeySig, semitones: number): KeySig {
  const s = ((semitones % 12) + 12) % 12;
  // Oktav kayması tonu değiştirmez (Fa♯ majör Sol♭ majöre dönmesin).
  if (s === 0) return k;
  // Bir yarım ton = 7 beşli (mod 12). Aday: fifths + 7s, ±12.
  const r = (((k.fifths + 7 * s) % 12) + 12) % 12; // 0…11
  const cands = [r, r - 12].filter((f) => f >= -7 && f <= 7);
  // Eşit armatürde (Fa♯ / Sol♭): tonik harfi aralığın doğal harf kaymasına uyan seçilir (Si + beşli = Fa♯, Sol♭ değil).
  const letter = (f: number) => STEPS.indexOf(tonic({ fifths: f, mode: k.mode }).step);
  const natural = (((letter(k.fifths) + Math.round((s * 7) / 12)) % 7) + 7) % 7;
  const rank = (f: number) => Math.abs(f) * 4 + (letter(f) === natural ? 0 : 2) + (f < 0 ? 0 : 1);
  const best = cands.reduce((a, b) => (rank(b) < rank(a) ? b : a));
  return { fifths: best, mode: k.mode };
}

/** Eski tondan yeni tona geçişte harf kayması (basamak) — tonik harfleri arasındaki fark. */
function stepShift(from: KeySig, to: KeySig, semitones: number): number {
  const a = tonic(from);
  const b = tonic(to);
  let shift = STEPS.indexOf(b.step) - STEPS.indexOf(a.step);
  // Yön: yarım ton kaymasıyla aynı işaret ve yakın büyüklükte olsun.
  const approx = Math.round((semitones * 7) / 12);
  while (shift - approx > 3) shift -= 7;
  while (approx - shift > 3) shift += 7;
  return shift;
}

export function transposePitch(p: Pitch, semitones: number, shift: number): Pitch {
  const d = diatonic(p) + shift;
  const octave = Math.floor(d / 7);
  const step = STEPS[((d % 7) + 7) % 7];
  const natural = midi({ step, octave, alter: 0 });
  const alter = midi(p) + semitones - natural;
  if (!p.aeu) return { step, octave, alter };
  // Koma işaretli nota: yarım ses ≈ 4,5 koma; toplam sapmaya en yakın AEU işareti (ya da işaretsiz).
  const k = alter * 4.5 + p.aeu;
  const best = [0, ...AEU_ACCIDENTALS.map((a) => a.aeu)].reduce((x, y) => (Math.abs(y - k) < Math.abs(x - k) ? y : x));
  return best ? { step, octave, alter: 0, aeu: best } : { step, octave, alter: 0 };
}

const ROOT_RE = /^([A-G])(#|b|♯|♭)?/;

/** Akor sembolünü transpoze eder: "F#m7/C#" +1 (yeni ton La majör) → "Gm7/D". */
export function transposeChord(symbol: string, semitones: number, shift: number): string {
  const one = (s: string) => {
    const m = ROOT_RE.exec(s);
    if (!m) return s;
    const alter = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
    const p = transposePitch({ step: m[1] as Step, octave: 4, alter }, semitones, shift);
    const acc = p.alter === 1 ? '#' : p.alter === -1 ? 'b' : p.alter === 2 ? '##' : p.alter === -2 ? 'bb' : '';
    return p.step + acc + s.slice(m[0].length);
  };
  const [main, bass] = symbol.split('/');
  return bass !== undefined && ROOT_RE.test(bass) ? `${one(main)}/${one(bass)}` : one(symbol);
}

/** Ölçü başına hedef ton ve harf kayması. `from`/`to`: bölgenin kaynak ve hedef tonu. */
interface Region {
  to: KeySig;
  shift: number;
}

/** Eserin (konser) ton bölgelerinden her ölçünün kaynak → hedef tonunu çıkarır. */
function regionsOf(p: Project, semitones: number, dir: 'out' | 'back'): Region[] {
  // out: konser → kaydırılmış; back: kaydırılmış (konser tonu + semitones) → konser.
  const pair = (k: KeySig) => (dir === 'out' ? { from: k, to: transposeKey(k, semitones) } : { from: transposeKey(k, semitones), to: k });
  const sem = dir === 'out' ? semitones : -semitones;
  let cur = pair(p.key);
  return p.measures.map((m) => {
    if (m.key) cur = pair(m.key);
    return { to: cur.to, shift: stepShift(cur.from, cur.to, sem) };
  });
}

function transposeBars(st: Staff, regions: Region[], semitones: number): Staff {
  const te = (e: MusicEvent, bi: number): MusicEvent => {
    const { to: k, shift } = regions[bi] ?? regions[regions.length - 1];
    const chord = e.chord ? transposeChord(e.chord, semitones, shift) : undefined;
    const tp = (x: Pitch) => simplify(transposePitch(x, semitones, shift), k.fifths);
    const base = e.kind === 'rest' ? e : { ...e, pitches: e.pitches.map(tp), ...(e.graces ? { graces: e.graces.map((g) => ({ ...g, pitches: g.pitches.map(tp) })) } : {}) };
    return chord ? { ...base, chord } : base;
  };
  return { ...st, voices: st.voices.map((v) => ({ ...v, bars: v.bars.map((b, bi) => ({ ...b, events: b.events.map((e) => te(e, bi)) })) })) };
}

/** Bütün eseri transpoze eder (perde, ton ve ton değişimleri, akorlar). Yazımda aşırı değiştirici (𝄪/𝄫) çıkarsa eşsesle sadeleştirir. */
export function transposeProject(p: Project, semitones: number): Project {
  if (semitones === 0) return p;
  const regions = regionsOf(p, semitones, 'out');
  return {
    ...p,
    key: transposeKey(p.key, semitones),
    measures: p.measures.map((m) => (m.key ? { ...m, key: transposeKey(m.key, semitones) } : m)),
    staves: p.staves.map((s) => transposeBars(s, regions, semitones)),
  };
}

/**
 * Tek porteyi transpoze eder; eserin (konser) tonu değişmez. Porte kendi tonunda yazılır:
 * `transposeKey(konser tonu, semitones)`. `back`: kaydırılmış porteyi konser perdesine geri çevirir.
 */
export function transposeStaff(p: Project, st: Staff, semitones: number, back = false): Staff {
  if (semitones === 0) return st;
  return transposeBars(st, regionsOf(p, semitones, back ? 'back' : 'out'), back ? -semitones : semitones);
}

function simplify(p: Pitch, fifths: number): Pitch {
  if (p.aeu || Math.abs(p.alter) < 2) return p;
  // Çift diyez/bemolü komşu harfe çevir (ör. Fa𝄪 → Sol).
  const m = midi(p);
  const dir = p.alter > 0 ? 1 : -1;
  const d = diatonic(p) + dir;
  const octave = Math.floor(d / 7);
  const step = STEPS[((d % 7) + 7) % 7];
  const alter = m - midi({ step, octave, alter: 0 });
  void fifths;
  return { step, octave, alter };
}

export { keyAlter };
