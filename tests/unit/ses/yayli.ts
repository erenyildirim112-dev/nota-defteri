/**
 * Sentetik yaylı grubu: keman I, keman II, viyola, çello. Yay sesi tınısı (testere dişine yakın, gövde formantları),
 * hafif vibrato ve akort sapması, yumuşak girişler, isteğe bağlı yankı ve gürültü. Tohumlu rastgele: hep aynı.
 * Parçalar özgündür (basit armonik yürüyüşler).
 */
import { rng } from './synth';

export interface Part {
  name: string;
  /** [midi | null (es), süre (dörtlük)] */
  notes: [number | null, number][];
}

export interface Ensemble {
  name: string;
  bpm: number;
  meter: { count: number; unit: number; groups: number[] };
  /** Baştaki öncül (dörtlük): ilk ölçü başından önce çalınan kısım (yalnız 1. partide) */
  pickup?: number;
  parts: Part[];
}

export interface StringOptions {
  reverb?: number;
  noise?: number;
  vibrato?: number; // yarım ton
  jitter?: number; // s, giriş oynaması
  /** Önce sessizlik (s) */
  lead?: number;
  tempoDrift?: number;
}

export interface PolyTruth {
  part: number;
  at: number; // dörtlük (öncül hariç, ilk ölçü başından)
  len: number;
  midi: number;
}

export function synthStrings(e: Ensemble, o: StringOptions = {}, seed = 1, sr = 22050): { samples: Float32Array; truth: PolyTruth[] } {
  const rand = rng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());
  const lead = o.lead ?? 0.6;
  const spb = 60 / e.bpm;
  const pick = e.pickup ?? 0;
  const total = Math.max(...e.parts.map((p) => p.notes.reduce((s, n) => s + n[1], 0)));
  const k = ((1 / (o.tempoDrift ?? 1)) - 1) / total;
  const beatTime = (b: number) => spb * (b + (k * b * b) / 2);
  const out = new Float32Array(Math.ceil((lead + beatTime(total) + 1.2) * sr));
  const truth: PolyTruth[] = [];
  const vib = o.vibrato ?? 0.18;
  e.parts.forEach((part, pi) => {
    // 1. parti öncülle başlar; diğerleri öncül kadar susar.
    let beat = pi === 0 ? 0 : pick;
    let phase = 0;
    const detune = (rand() - 0.5) * 0.12; // ±6 sent
    const gain = [0.22, 0.17, 0.17, 0.24][pi % 4];
    for (const [midi, len] of part.notes) {
      const start = beat;
      beat += len;
      if (midi === null) continue;
      truth.push({ part: pi, at: start - pick, len, midi });
      const t0 = lead + beatTime(start) + (rand() * 2 - 1) * (o.jitter ?? 0.02);
      const t1 = lead + beatTime(beat) - 0.03 + (rand() * 2 - 1) * 0.01;
      const vp = rand() * 6.28;
      const vr = 5 + rand() * 1.5;
      const atk = 0.04 + rand() * 0.04;
      for (let i = Math.max(0, Math.floor(t0 * sr)); i < Math.min(out.length, (t1 + 0.08) * sr); i++) {
        const t = i / sr;
        const u = t - t0;
        const st = midi + detune + vib * Math.min(1, u / 0.3) * Math.sin(2 * Math.PI * vr * u + vp);
        const f = 440 * 2 ** ((st - 69) / 12);
        phase += (2 * Math.PI * f) / sr;
        let s = 0;
        for (let h = 1; h <= 16; h++) {
          const fh = f * h;
          if (fh > sr / 2.3) break;
          // Yay sesi: 1/h eğim + gövde rezonansları (~280, 450, 1100, 2500 Hz)
          const body =
            0.6 + 1.2 * Math.exp(-(((fh - 280) / 90) ** 2)) + 0.9 * Math.exp(-(((fh - 450) / 120) ** 2)) + 0.8 * Math.exp(-(((fh - 1100) / 300) ** 2)) + 0.5 * Math.exp(-(((fh - 2500) / 600) ** 2));
          s += (Math.sin(phase * h) / h) * body;
        }
        const env = Math.min(1, u / atk) * (t < t1 ? 1 : Math.max(0, 1 - (t - t1) / 0.08));
        out[i] += gain * 0.35 * s * env * (1 + 0.04 * Math.sin(2 * Math.PI * 3.1 * u));
      }
    }
  });
  if (o.reverb) reverb(out, sr, o.reverb);
  for (let i = 0; i < out.length; i++) out[i] += (o.noise ?? 0.004) * gauss();
  return { samples: out, truth };
}

function reverb(x: Float32Array, sr: number, rt60: number) {
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((d) => Math.round(d * sr));
  const wet = new Float32Array(x.length);
  for (const D of combs) {
    const g = 10 ** ((-3 * D) / (sr * rt60));
    const buf = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) buf[i] = x[i] + (i >= D ? g * buf[i - D] : 0);
    for (let i = 0; i < x.length; i++) wet[i] += buf[i] / combs.length;
  }
  for (const [d, g] of [[0.005, 0.7], [0.0017, 0.7]] as const) {
    const D = Math.round(d * sr);
    const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) y[i] = -g * wet[i] + (i >= D ? wet[i - D] + g * y[i - D] : 0);
    wet.set(y);
  }
  for (let i = 0; i < x.length; i++) x[i] = 0.8 * x[i] + 0.3 * wet[i];
}

const Q = 1; // dörtlük
const H = 2;
const E = 0.5;
const W = 4;

/** Test parçaları: hepsi özgün. */
export const ENSEMBLES: Ensemble[] = [
  {
    name: 'koral 4/4',
    bpm: 72,
    meter: { count: 4, unit: 4, groups: [1, 1, 1, 1] },
    parts: [
      { name: 'Keman I', notes: [[76, Q], [74, Q], [72, Q], [74, Q], [76, H], [79, H], [77, Q], [76, Q], [74, Q], [72, Q], [71, H], [72, H]] },
      { name: 'Keman II', notes: [[72, Q], [71, Q], [69, Q], [71, Q], [72, H], [74, H], [72, Q], [72, Q], [69, Q], [69, Q], [67, H], [67, H]] },
      { name: 'Viyola', notes: [[67, Q], [67, Q], [64, Q], [65, Q], [67, H], [67, H], [69, Q], [67, Q], [65, Q], [64, Q], [62, H], [64, H]] },
      { name: 'Viyolonsel', notes: [[48, Q], [55, Q], [57, Q], [55, Q], [48, H], [47, H], [53, Q], [52, Q], [50, Q], [45, Q], [43, H], [48, H]] },
    ],
  },
  {
    name: 'ezgi + eşlik 3/4',
    bpm: 96,
    meter: { count: 3, unit: 4, groups: [1, 1, 1] },
    parts: [
      { name: 'Keman I', notes: [[79, H], [76, Q], [77, E], [76, E], [74, Q], [72, Q], [74, H + Q], [76, H], [72, Q], [71, Q], [69, Q], [71, Q], [72, H + Q]] },
      { name: 'Keman II', notes: [[null, Q], [64, Q], [64, Q], [null, Q], [65, Q], [65, Q], [null, Q], [65, Q], [65, Q], [null, Q], [64, Q], [64, Q], [null, Q], [65, Q], [65, Q], [null, Q], [64, Q], [64, Q]] },
      { name: 'Viyola', notes: [[null, Q], [60, Q], [60, Q], [null, Q], [62, Q], [62, Q], [null, Q], [59, Q], [59, Q], [null, Q], [60, Q], [60, Q], [null, Q], [62, Q], [62, Q], [null, Q], [60, Q], [60, Q]] },
      { name: 'Viyolonsel', notes: [[48, H + Q], [50, H + Q], [43, H + Q], [48, H + Q], [41, H + Q], [48, H + Q]] },
    ],
  },
  {
    name: 'öncüllü 4/4, sekizlikler',
    bpm: 88,
    pickup: 1,
    meter: { count: 4, unit: 4, groups: [1, 1, 1, 1] },
    parts: [
      { name: 'Keman I', notes: [[71, Q], [72, E], [74, E], [76, E], [77, E], [79, Q], [76, Q], [74, E], [72, E], [71, E], [72, E], [74, H], [72, E], [71, E], [69, E], [71, E], [72, H], [72, W]] },
      { name: 'Keman II', notes: [[67, H], [67, H], [65, H], [65, H], [64, H], [64, H], [64, W]] },
      { name: 'Viyola', notes: [[64, H], [64, H], [62, H], [59, H], [60, H], [62, H], [60, W]] },
      { name: 'Viyolonsel', notes: [[48, Q], [48, Q], [52, Q], [48, Q], [50, Q], [55, Q], [43, Q], [55, Q], [45, Q], [53, Q], [43, Q], [55, Q], [36, W]] },
    ],
  },
  {
    name: 'öncüllü 6/8 barkarol',
    bpm: 100,
    pickup: 0.5,
    meter: { count: 6, unit: 8, groups: [3, 3] },
    parts: [
      { name: 'Keman I', notes: [[67, E], [72, 1.5], [71, E], [72, E], [74, E], [76, 1.5], [74, 1.5], [72, E], [71, E], [69, E], [67, 1.5], [72, 3]] },
      { name: 'Keman II', notes: [[64, 1.5], [67, 1.5], [67, 1.5], [65, 1.5], [64, 1.5], [62, 1.5], [64, 3]] },
      { name: 'Viyola', notes: [[55, 1.5], [55, 1.5], [60, 1.5], [59, 1.5], [57, 1.5], [59, 1.5], [55, 3]] },
      { name: 'Viyolonsel', notes: [[48, Q], [55, E], [43, Q], [55, E], [48, Q], [55, E], [43, Q], [55, E], [45, Q], [52, E], [43, Q], [50, E], [48, 3]] },
    ],
  },
];
