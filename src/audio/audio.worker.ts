/// <reference lib="webworker" />
import { analyzeAll, type AnalyzeOptions } from './analyze';

// Ses çözümleme ayrı iş parçacığında: arayüz donmaz.
self.onmessage = async (e: MessageEvent<{ samples: Float32Array; sr: number; opts: AnalyzeOptions }>) => {
  try {
    const res = await analyzeAll(e.data.samples, e.data.sr, e.data.opts, (p, stage) => self.postMessage({ kind: 'progress', p, stage }));
    self.postMessage({ kind: 'done', res });
  } catch (err) {
    self.postMessage({ kind: 'error', message: (err as Error).message });
  }
};
