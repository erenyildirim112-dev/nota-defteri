/** Partisyon ölçümü: bulunan notalar gerçek notalarla (perde + ölçüye göre tam konum) karşılaştırılır. */
import type { EnsembleResult } from '../../../src/audio/ensemble';
import type { Ensemble, PolyTruth } from './yayli';

export interface EnsembleScore {
  recall: number;
  precision: number;
  /** eşleşen notalardan doğru partide olanlar */
  partAcc: number;
  /** gerçek notası bir oktav kaymış yazılanlar */
  octave: number;
  parts: number;
  detail: string;
}

export function scoreEnsemble(e: Ensemble, truth: PolyTruth[], res: EnsembleResult, unitTicks: number): EnsembleScore {
  const mq = (e.meter.count * 4) / e.meter.unit;
  // Öncül varsa 1. ölçü eksik ölçüdür (eslerle tamamlanır); ilk tam ölçü mq dörtlükte başlar.
  const pad = e.pickup ? mq : 0;
  const T = truth.map((t) => ({ ...t, pos: t.at + pad }));
  const O = res.grid.map((g) => ({ ...g, pos: ((g.at + res.downbeat) * unitTicks) / 480 }));
  const used = new Set<number>();
  let hit = 0;
  let partOk = 0;
  let octave = 0;
  const missed: string[] = [];
  const octs: string[] = [];
  for (const t of T) {
    const j = O.findIndex((o, k) => !used.has(k) && o.midi === t.midi && Math.abs(o.pos - t.pos) < 1e-6);
    if (j >= 0) {
      used.add(j);
      hit++;
      if (O[j].part === t.part) partOk++;
    } else {
      const near = O.filter((o) => o.midi === t.midi && Math.abs(o.pos - t.pos) <= 1).map((o) => o.pos.toFixed(2));
      missed.push(`${t.part}:${t.midi}@${t.pos}${near.length ? `(~${near.join('/')})` : ''}`);
    }
  }
  // Oktav hatası: yazılan fazla nota, aynı konumda bir oktav uzaktaki gerçek notanın yerine geçmiş.
  O.forEach((o, k) => {
    if (used.has(k)) return;
    const t = T.find((t) => Math.abs(o.midi - t.midi) === 12 && Math.abs(o.pos - t.pos) < 1e-6);
    if (t) {
      octave++;
      octs.push(`${t.part}:${t.midi}@${t.pos}→${o.part}:${o.midi}`);
    }
  });
  const extra = O.filter((_, k) => !used.has(k)).map((o) => `${o.part}:${o.midi}@${o.pos}`);
  return {
    recall: hit / T.length,
    precision: O.length ? hit / O.length : 0,
    partAcc: hit ? partOk / hit : 0,
    octave,
    parts: res.parts.length,
    detail: `oktav ${octs.join(' ')} | kaçan ${missed.slice(0, 12).join(' ')} | fazla ${extra.slice(0, 12).join(' ')}`,
  };
}
