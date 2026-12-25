/**
 * Çok sesli nota çözümleme: Spotify "Basic Pitch" modeli (TensorFlow.js grafik modeli, public/modeller/basic-pitch).
 *
 * Model ve aşağıdaki pencereleme / not çıkarma mantığı Spotify'ın basic-pitch-ts projesinden uyarlanmıştır:
 *   Copyright 2022 Spotify AB — Apache License 2.0 (public/modeller/basic-pitch/LICENSE.txt).
 * Değişiklikler: TensorFlow.js 4 çekirdeğiyle çalışır; çıktılar düz dizilerde tutulur; "melodia" adımındaki
 * her yinelemede tüm matrisi tarayan döngü, sıralı tek geçişle (eşdeğer sonuç) yazıldı — uzun kayıtlarda
 * dakikalar yerine saniyeler sürer; zaman dönüşümü aynıdır.
 */
import type { GraphModel } from '@tensorflow/tfjs-converter';
import type * as TF from '@tensorflow/tfjs-core';

export const POLY_RATE = 22050;
const FFT_HOP = 256;
const ANNOTATIONS_FPS = Math.floor(POLY_RATE / FFT_HOP); // 86
const AUDIO_WINDOW_LENGTH = 2;
const AUDIO_N_SAMPLES = POLY_RATE * AUDIO_WINDOW_LENGTH - FFT_HOP; // 43844
const N_OVERLAPPING_FRAMES = 30;
const N_OVERLAP_OVER_2 = N_OVERLAPPING_FRAMES / 2;
const OVERLAP_LENGTH = N_OVERLAPPING_FRAMES * FFT_HOP;
const HOP_SIZE = AUDIO_N_SAMPLES - OVERLAP_LENGTH;
const ANNOT_N_FRAMES = ANNOTATIONS_FPS * AUDIO_WINDOW_LENGTH;
const WINDOW_OFFSET = (FFT_HOP / POLY_RATE) * (ANNOT_N_FRAMES - AUDIO_N_SAMPLES / FFT_HOP) + 0.0018;
export const N_PITCHES = 88;
const MIDI_OFFSET = 21;

/** Model çıktısı: kare başına 88 perde (A0…C8) için nota sürüyor / başlıyor olasılıkları. */
export interface PolyOutput {
  nFrames: number;
  /** nFrames × 88, satır satır */
  frames: Float32Array;
  onsets: Float32Array;
}

/** Çok sesli ham nota (saniye). */
export interface PolyNote {
  on: number;
  off: number;
  midi: number;
  /** 0–1: modelin ortalama güveni (ses gücüyle ilişkili) */
  amp: number;
  /** 0–1: başlangıçtaki "nota başlıyor" olasılığı */
  onset: number;
  /** 0–1: başlangıçtan hemen önceki en düşük "nota sürüyor" olasılığı (aynı perdenin yeniden çekilişinde düşer) */
  pre: number;
  /** Önceden belli parti (sunucuda ayrılmış parça: vokal, bas…); yoksa partiler kestirilir. */
  part?: number;
}

export const frameToTime = (frame: number) => (frame * FFT_HOP) / POLY_RATE - WINDOW_OFFSET * Math.floor(frame / ANNOT_N_FRAMES);

/** Sesi modele verir (2 sn'lik örtüşen pencereler). `tf`: yüklenmiş TensorFlow.js çekirdeği. */
export async function runModel(tf: typeof TF, model: GraphModel, audio: Float32Array, onProgress?: (p: number) => void): Promise<PolyOutput> {
  const padded = new Float32Array(OVERLAP_LENGTH / 2 + audio.length);
  padded.set(audio, OVERLAP_LENGTH / 2);
  const nOut = Math.floor(audio.length * (ANNOTATIONS_FPS / POLY_RATE));
  const nWin = Math.max(1, Math.ceil((padded.length - AUDIO_N_SAMPLES) / HOP_SIZE) + 1);
  const frames = new Float32Array(nOut * N_PITCHES);
  const onsets = new Float32Array(nOut * N_PITCHES);
  let done = 0;
  for (let w = 0; w < nWin && done < nOut; w++) {
    onProgress?.(w / nWin);
    const win = new Float32Array(AUDIO_N_SAMPLES);
    win.set(padded.subarray(w * HOP_SIZE, Math.min(padded.length, w * HOP_SIZE + AUDIO_N_SAMPLES)));
    const input = tf.tensor3d(win, [1, AUDIO_N_SAMPLES, 1]);
    const [fr, on] = model.execute(input, ['Identity_1', 'Identity_2']) as TF.Tensor[];
    const fd = (await fr.data()) as Float32Array;
    const od = (await on.data()) as Float32Array;
    input.dispose();
    fr.dispose();
    on.dispose();
    const per = fd.length / N_PITCHES; // pencere başına kare (172)
    const keep = per - 2 * N_OVERLAP_OVER_2;
    const n = Math.min(keep, nOut - done);
    frames.set(fd.subarray(N_OVERLAP_OVER_2 * N_PITCHES, (N_OVERLAP_OVER_2 + n) * N_PITCHES), done * N_PITCHES);
    onsets.set(od.subarray(N_OVERLAP_OVER_2 * N_PITCHES, (N_OVERLAP_OVER_2 + n) * N_PITCHES), done * N_PITCHES);
    done += n;
    // Ana iş parçacığında çalışıyorsa arayüz soluk alsın.
    if (w % 4 === 3) await new Promise((r) => setTimeout(r, 0));
  }
  onProgress?.(1);
  return { nFrames: done, frames: frames.subarray(0, done * N_PITCHES), onsets: onsets.subarray(0, done * N_PITCHES) };
}

export interface DecodeOptions {
  onsetThresh?: number;
  frameThresh?: number;
  /** Kare cinsinden en kısa nota */
  minNoteLen?: number;
  energyTolerance?: number;
  minMidi?: number;
  maxMidi?: number;
}

/**
 * Model çıktısından notalar (basic-pitch `outputToNotesPoly`, ilk değerler aynı):
 * başlama olasılığının yerel tepeleri nota başlatır, sürme olasılığı eşiğin altında kalana dek sürer;
 * ardından başlaması kaçırılmış ama güçlü süren sesler de eklenir.
 */
export function decodeNotes(out: PolyOutput, o: DecodeOptions = {}): PolyNote[] {
  const onsetThresh = o.onsetThresh ?? 0.5;
  const frameThresh = o.frameThresh ?? 0.3;
  const minNoteLen = o.minNoteLen ?? 11;
  const tol = o.energyTolerance ?? 11;
  const lo = Math.max(0, (o.minMidi ?? 21) - MIDI_OFFSET);
  const hi = Math.min(N_PITCHES - 1, (o.maxMidi ?? 108) - MIDI_OFFSET);
  const T = out.nFrames;
  const P = N_PITCHES;
  const F = out.frames;
  const at = (t: number, p: number) => F[t * P + p];
  // Çıkarılan başlangıçlar: sürme olasılığındaki ani artış (1 ve 2 kare farkının küçüğü), başlama ile aynı ölçeğe.
  const inferred = new Float32Array(T * P);
  let onMax = 0;
  let diffMax = 0;
  for (let i = 0; i < T * P; i++) onMax = Math.max(onMax, out.onsets[i]);
  for (let t = 2; t < T; t++)
    for (let p = 0; p < P; p++) {
      const d = Math.max(0, Math.min(at(t, p) - at(t - 1, p), at(t, p) - at(t - 2, p)));
      inferred[t * P + p] = d;
      diffMax = Math.max(diffMax, d);
    }
  for (let i = 0; i < T * P; i++) inferred[i] = Math.max(out.onsets[i], diffMax > 0 ? (onMax * inferred[i]) / diffMax : 0);

  // Başlangıç adayları: zaman ekseninde yerel tepe ve eşik üstü; sondan başa işlenir (özgün sırayla).
  const starts: [number, number][] = [];
  for (let t = 0; t < T; t++)
    for (let p = lo; p <= hi; p++) {
      const v = inferred[t * P + p];
      if (v <= onsetThresh) continue;
      if (t > 0 && !(v > inferred[(t - 1) * P + p])) continue;
      if (t < T - 1 && !(v > inferred[(t + 1) * P + p])) continue;
      starts.push([t, p]);
    }
  starts.sort((a, b) => b[0] - a[0] || b[1] - a[1]);

  const energy = new Float32Array(F);
  const notes: PolyNote[] = [];
  const clear = (t: number, p: number) => {
    energy[t * P + p] = 0;
    if (p < P - 1) energy[t * P + p + 1] = 0;
    if (p > 0) energy[t * P + p - 1] = 0;
  };
  const push = (a: number, b: number, p: number) => {
    let s = 0;
    for (let t = a; t < b; t++) s += at(t, p);
    let on = 0;
    for (let t = Math.max(0, a - 2); t <= Math.min(T - 1, a + 2); t++) on = Math.max(on, out.onsets[t * P + p]);
    let pre = 1;
    for (let t = Math.max(0, a - 6); t < a; t++) pre = Math.min(pre, at(t, p));
    if (a === 0) pre = 0;
    notes.push({ on: frameToTime(a), off: frameToTime(b), midi: p + MIDI_OFFSET, amp: s / (b - a), onset: on, pre });
  };
  for (const [t0, p] of starts) {
    if (t0 >= T - 1) continue;
    let i = t0 + 1;
    let k = 0;
    while (i < T - 1 && k < tol) {
      k = energy[i * P + p] < frameThresh ? k + 1 : 0;
      i++;
    }
    i -= k;
    if (i - t0 <= minNoteLen) continue;
    for (let t = t0; t < i; t++) clear(t, p);
    push(t0, i, p);
  }

  // "Melodia" adımı: kalan en güçlü enerjiden başlayarak ileri-geri izlenir. Kalan enerji yalnız azaldığından,
  // değerleri bir kez büyükten küçüğe sıralayıp sıfırlanmamış olanları sırayla almak özgün döngüyle eşdeğerdir.
  const cand: number[] = [];
  for (let t = 0; t < T; t++) for (let p = lo; p <= hi; p++) if (energy[t * P + p] > frameThresh) cand.push(t * P + p);
  cand.sort((a, b) => energy[b] - energy[a]);
  for (const idx of cand) {
    if (energy[idx] <= frameThresh) continue;
    const mid = Math.floor(idx / P);
    const p = idx % P;
    energy[idx] = 0;
    let i = mid + 1;
    let k = 0;
    while (i < T - 1 && k < tol) {
      k = energy[i * P + p] < frameThresh ? k + 1 : 0;
      clear(i, p);
      i++;
    }
    const end = i - 1 - k;
    i = mid - 1;
    k = 0;
    while (i > 0 && k < tol) {
      k = energy[i * P + p] < frameThresh ? k + 1 : 0;
      clear(i, p);
      i--;
    }
    const start = i + 1 + k;
    if (end - start <= minNoteLen) continue;
    push(start, end, p);
  }
  return notes.sort((a, b) => a.on - b.on || a.midi - b.midi);
}
