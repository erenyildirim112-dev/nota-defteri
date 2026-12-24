/**
 * Perde çerçevesi ve yardımcılar. Perdeyi `melody.ts` (baskın ezgi izleyici) bulur; ses için 16 kHz mono yeterlidir.
 * Her 10 ms'de bir çerçeve: temel frekans (Hz, perdesizse 0), güven (0–1), seçilen perdenin göreli gücü.
 */
export interface Frame {
  /** saniye */
  t: number;
  /** Hz; 0 = perdesiz (nefes, sessizlik, gürültü) */
  f0: number;
  /** 1'e yakın = net perde */
  conf: number;
  rms: number;
}

/** Çözümleme örnekleme hızı. */
export const ANALYSIS_RATE = 16_000;

export const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440);
export const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Basit yeniden örnekleme (alçak geçiren ortalama + doğrusal ara değer), mono girdi. */
export function resample(x: Float32Array, from: number, to = ANALYSIS_RATE): Float32Array {
  if (from === to) return x;
  const ratio = from / to;
  // Örtüşmeyi azaltmak için kayan ortalama (oran kadar örnek)
  const k = Math.max(1, Math.round(ratio));
  let src = x;
  if (k > 1) {
    src = new Float32Array(x.length);
    let acc = 0;
    for (let i = 0; i < x.length; i++) {
      acc += x[i];
      if (i >= k) acc -= x[i - k];
      src[i] = acc / Math.min(i + 1, k);
    }
  }
  const n = Math.floor(x.length / ratio);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * ratio + (k - 1) / 2;
    const j = Math.min(Math.floor(p), src.length - 2);
    const f = p - j;
    out[i] = src[j] * (1 - f) + src[j + 1] * f;
  }
  return out;
}

/**
 * Kaliteli yeniden örnekleme: pencereli sinc alçak geçiren süzgeç (Blackman, her yanda 8 sıfır geçişi) ile
 * kesirli oranda ara değer. Çekirdek tablodan okunur (hızlı). Çok sesli model 22 050 Hz ister; basit
 * ortalama ile katlanan tiz bileşenler sahte perdeler doğurur.
 */
export function resampleHQ(x: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return x;
  const ratio = from / to;
  const fc = Math.min(1, 1 / ratio) * 0.94; // kaynak Nyquist'ine göre kesim
  const ZC = 8;
  const half = Math.ceil(ZC / fc); // kaynak örnek cinsinden yarı genişlik
  const RES = 256;
  const table = new Float32Array(half * RES + 2);
  for (let i = 0; i < table.length; i++) {
    const t = i / RES;
    const s = t === 0 ? 1 : Math.sin(Math.PI * fc * t) / (Math.PI * fc * t);
    const w = t >= half ? 0 : 0.42 + 0.5 * Math.cos((Math.PI * t) / half) + 0.08 * Math.cos((2 * Math.PI * t) / half);
    table[i] = fc * s * w;
  }
  const kernel = (d: number) => {
    const a = Math.abs(d) * RES;
    const i = Math.floor(a);
    const f = a - i;
    return i + 1 < table.length ? table[i] * (1 - f) + table[i + 1] * f : 0;
  };
  const n = Math.floor(x.length / ratio);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * ratio;
    const c = Math.floor(p);
    let acc = 0;
    const lo = Math.max(0, c - half + 1);
    const hi = Math.min(x.length - 1, c + half);
    for (let j = lo; j <= hi; j++) acc += x[j] * kernel(p - j);
    out[i] = acc;
  }
  return out;
}
