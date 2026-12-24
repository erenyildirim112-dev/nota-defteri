/**
 * Çok sesli modeli (Basic Pitch) ve TensorFlow.js'i ilk kullanımda yükler. WebAssembly (SIMD) arka ucu
 * telefonda da hızlıdır; desteklenmezse işlemci arka ucu. Dosyalar ilk kullanımda önbelleğe alınır
 * (çevrimdışı çalışır).
 */
import wasmUrl from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm.wasm?url';
import simdUrl from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-simd.wasm?url';
import threadedUrl from '@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-threaded-simd.wasm?url';
import type { GraphModel } from '@tensorflow/tfjs-converter';
import type * as TF from '@tensorflow/tfjs-core';

let cached: Promise<{ tf: typeof TF; model: GraphModel }> | null = null;

export function loadPolyModel(modelUrl: string): Promise<{ tf: typeof TF; model: GraphModel }> {
  cached ??= (async () => {
    const tf = await import('@tensorflow/tfjs-core');
    await import('@tensorflow/tfjs-backend-cpu');
    const wasm = await import('@tensorflow/tfjs-backend-wasm');
    wasm.setWasmPaths({ 'tfjs-backend-wasm.wasm': wasmUrl, 'tfjs-backend-wasm-simd.wasm': simdUrl, 'tfjs-backend-wasm-threaded-simd.wasm': threadedUrl });
    let ok = false;
    try {
      ok = await tf.setBackend('wasm');
    } catch {
      ok = false;
    }
    if (!ok) await tf.setBackend('cpu');
    await tf.ready();
    const { loadGraphModel } = await import('@tensorflow/tfjs-converter');
    const model = await loadGraphModel(modelUrl);
    return { tf, model };
  })();
  cached.catch(() => {
    cached = null;
  });
  return cached;
}
