/**
 * Akort aleti ve "seni dinleyen nota" için anlık perde bulma: YIN (de Cheveigné & Kawahara 2002).
 * Kısa bir pencerede (≈ 46 ms) tek sesli perdeyi ve netliğini verir; sessizlikte null.
 */
import { KOMA_SEMITONES, SOLFEGE } from '../model/pitch';
import type { Step } from '../model/types';

export interface Detected {
  hz: number;
  /** 0–1: periyodikliğin netliği (1 = saf ton). */
  clarity: number;
  rms: number;
}

export function detectPitch(buf: Float32Array, sr: number, minHz = 50, maxHz = 1800, threshold = 0.15): Detected | null {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.008) return null;
  const maxTau = Math.min(Math.floor(sr / minHz), Math.floor(buf.length / 2));
  const minTau = Math.max(2, Math.floor(sr / maxHz));
  const W = buf.length - maxTau;
  const d = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const x = buf[i] - buf[i + tau];
      s += x * x;
    }
    d[tau] = s;
  }
  // Toplamlı ortalamaya göre normalleştirilmiş fark.
  const cmnd = new Float32Array(maxTau + 1);
  cmnd[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    run += d[tau];
    cmnd[tau] = run ? (d[tau] * tau) / run : 1;
  }
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (cmnd[t] < threshold) {
      while (t + 1 <= maxTau && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) {
    // Eşiğin altı yoksa en derin çukur (gürültülü ama perdeli ses).
    let best = minTau;
    for (let t = minTau; t <= maxTau; t++) if (cmnd[t] < cmnd[best]) best = t;
    if (cmnd[best] > 0.35) return null;
    tau = best;
  }
  // Parabolik ara değer.
  const a = cmnd[tau - 1] ?? cmnd[tau];
  const b = cmnd[tau];
  const c = cmnd[tau + 1] ?? cmnd[tau];
  const den = a - 2 * b + c;
  const shift = den ? (a - c) / (2 * den) : 0;
  const hz = sr / (tau + Math.max(-1, Math.min(1, shift)));
  return { hz, clarity: Math.max(0, Math.min(1, 1 - b)), rms };
}

const NAMES: { step: Step; alter: number }[] = [
  { step: 'C', alter: 0 },
  { step: 'C', alter: 1 },
  { step: 'D', alter: 0 },
  { step: 'E', alter: -1 },
  { step: 'E', alter: 0 },
  { step: 'F', alter: 0 },
  { step: 'F', alter: 1 },
  { step: 'G', alter: 0 },
  { step: 'A', alter: -1 },
  { step: 'A', alter: 0 },
  { step: 'B', alter: -1 },
  { step: 'B', alter: 0 },
];

export interface TunerReading {
  /** En yakın eşit düzen notası (MIDI). */
  midi: number;
  /** Ad: "La", "Si♭", "Fa♯" ve oktav. */
  name: string;
  octave: number;
  /** Sapma (sent, −50…+50). */
  cents: number;
  /** Koma kipinde: en yakın 53 eşit bölüm basamağına göre sapma (koma, tam sayı) ve kalan sent. */
  komas: number;
  komaCents: number;
}

/** Frekansı nota adı ve sapmaya çevirir. `a4`: diyapazon (440, 442…). */
export function readingOf(hz: number, a4 = 440): TunerReading {
  const m = 69 + 12 * Math.log2(hz / a4);
  const midi = Math.round(m);
  const cents = Math.round((m - midi) * 1000) / 10;
  const n = NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  const komaF = (m - midi) / KOMA_SEMITONES;
  const komas = Math.round(komaF);
  return {
    midi,
    name: `${SOLFEGE[n.step]}${n.alter > 0 ? '♯' : n.alter < 0 ? '♭' : ''}`,
    octave,
    cents,
    komas,
    komaCents: Math.round((komaF - komas) * KOMA_SEMITONES * 1000) / 10,
  };
}
