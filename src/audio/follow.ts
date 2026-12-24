/**
 * "Seni dinleyen nota": çalınan/söylenen sesi dinleyip eserde nerede olunduğunu izler.
 * Beklenen nota dizisi (ilk porte, ilk ses, çalma sırasıyla; bağlı devamlar atlanır) ile canlı perde
 * karşılaştırılır. Oktav farkı önemsenmez (çalgılar farklı oktavdan çalabilir). Yanlış ya da atlanan
 * notalar için önündeki birkaç notaya bakılır; geriye gidilmez.
 */
import { midiFloat } from '../model/pitch';
import type { NoteEvent, Project } from '../model/types';
import { buildTimeline } from '../play/timeline';

export interface Expected {
  id: string;
  bar: number;
  /** Perde sınıfları (akorda birden çok). */
  pcs: number[];
}

/** Eserin beklenen nota dizisi (çalma sırası, tekrarlar açılmış). */
export function expectedNotes(p: Project): Expected[] {
  const tl = buildTimeline(p);
  const byId = new Map<string, NoteEvent>();
  for (const b of p.staves[0].voices[0].bars) for (const e of b.events) if (e.kind === 'note') byId.set(e.id, e);
  const out: Expected[] = [];
  let tied = false;
  for (const m of tl.marks) {
    const e = byId.get(m.id);
    if (!e) {
      tied = false;
      continue;
    }
    if (!tied) out.push({ id: e.id, bar: m.bar, pcs: [...new Set(e.pitches.map((x) => ((Math.round(midiFloat(x)) % 12) + 12) % 12))] });
    tied = !!e.tieNext;
  }
  return out;
}

const pcDist = (a: number, b: number) => {
  const d = Math.abs(a - b) % 12;
  return Math.min(d, 12 - d);
};

export class Follower {
  /** Son eşleşen notanın sırası (−1: başlamadı). */
  pos = -1;
  private cand: number | null = null;
  private candFrames = 0;
  private last: number | null = null;
  private silent = 0;

  constructor(
    readonly notes: Expected[],
    private lookahead = 4,
    /** Bir perdenin kabulü için gereken ardışık çerçeve sayısı. */
    private stable = 3,
  ) {}

  /**
   * Bir çerçevenin perdesini (kesirli MIDI, sessizse null) verir. Yeni notaya geçildiyse onu döndürür.
   */
  feed(m: number | null): Expected | null {
    if (m === null) {
      if (++this.silent >= 2) {
        this.last = null;
        this.cand = null;
        this.candFrames = 0;
      }
      return null;
    }
    this.silent = 0;
    const r = Math.round(m);
    if (this.cand === r) this.candFrames++;
    else {
      this.cand = r;
      this.candFrames = 1;
    }
    // Yeni nota: kararlı perde ve öncekinden farklı (ya da sessizlikten sonra aynı perde: yinelenen nota).
    if (this.candFrames !== this.stable || this.last === r) return null;
    this.last = r;
    const pc = ((r % 12) + 12) % 12;
    for (let k = 1; k <= this.lookahead && this.pos + k < this.notes.length; k++) {
      const n = this.notes[this.pos + k];
      if (n.pcs.some((x) => pcDist(x, pc) === 0)) {
        this.pos += k;
        return n;
      }
    }
    return null;
  }

  reset(to = -1) {
    this.pos = to;
    this.last = null;
    this.cand = null;
    this.candFrames = 0;
  }
}
