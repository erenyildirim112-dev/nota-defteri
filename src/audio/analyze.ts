/**
 * Kaydın çözümlenmesi (işçide ya da gerekirse ana iş parçacığında):
 * - baskın ezgi (16 kHz, tek ezgi yazımı için; hızlı),
 * - bütün sesler (22 050 Hz, çok sesli model; partisyon için) — "tek ezgi" seçilmediyse.
 */
import type { RawNote } from './notes';
import { ANALYSIS_RATE, resampleHQ } from './pitch';
import { decodeNotes, POLY_RATE, runModel, type PolyNote } from './poly';
import { loadPolyModel } from './polyModel';
import { analyze, type SourceKind } from './transcribe';

export interface AnalyzeOptions {
  kind: SourceKind;
  modelUrl: string;
}

export interface Analysis {
  notes: RawNote[];
  poly?: PolyNote[];
  /** Çok sesli çözümleme yapılamadıysa nedeni */
  polyError?: string;
}

export type Progress = (p: number, stage: string) => void;

export async function analyzeAll(mono: Float32Array, sr: number, o: AnalyzeOptions, onProgress: Progress): Promise<Analysis> {
  const wantPoly = o.kind !== 'melody';
  const share = wantPoly ? 0.2 : 1;
  const x16 = resampleHQ(mono, sr, ANALYSIS_RATE);
  const notes = analyze(x16, ANALYSIS_RATE, (p) => onProgress(p * share, 'Ezgi izleniyor…'));
  if (!wantPoly) return { notes };
  try {
    onProgress(share, 'Bütün sesler için model yükleniyor…');
    const { tf, model } = await loadPolyModel(o.modelUrl);
    const x22 = resampleHQ(mono, sr, POLY_RATE);
    const out = await runModel(tf, model, x22, (p) => onProgress(share + (1 - share) * p, 'Bütün sesler çözümleniyor…'));
    return { notes, poly: decodeNotes(out) };
  } catch (e) {
    return { notes, polyError: (e as Error).message || String(e) };
  }
}
