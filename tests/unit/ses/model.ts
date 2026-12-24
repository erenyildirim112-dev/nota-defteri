/** Testlerde Basic Pitch modelini dosyadan yükler (Node: WASM ya da CPU arka ucu). */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-cpu';
import { loadGraphModel, type GraphModel } from '@tensorflow/tfjs-converter';

let cached: Promise<{ tf: typeof tf; model: GraphModel }> | null = null;

export function testModel(backend = process.env.TF_ARKA ?? 'wasm') {
  cached ??= (async () => {
    if (backend === 'wasm') {
      const wasm = await import('@tensorflow/tfjs-backend-wasm');
      wasm.setWasmPaths(resolve('node_modules/@tensorflow/tfjs-backend-wasm/dist') + '/');
    }
    await tf.setBackend(backend);
    await tf.ready();
    const dir = resolve('public/modeller/basic-pitch');
    const json = JSON.parse(readFileSync(`${dir}/model.json`, 'utf8'));
    const bin = readFileSync(`${dir}/group1-shard1of1.bin`);
    const weights = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
    const model = await loadGraphModel(
      tf.io.fromMemory({ modelTopology: json.modelTopology, weightSpecs: json.weightsManifest[0].weights, weightData: weights, format: json.format, generatedBy: json.generatedBy, convertedBy: json.convertedBy }),
    );
    return { tf, model };
  })();
  return cached;
}
