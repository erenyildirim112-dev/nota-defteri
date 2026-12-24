/**
 * Kısa nota metni: "C4/4 D#4/8. r/4 C4+E4+G4/2~" — perde/süre(nokta)(~ bağ).
 * Doğal dille düzenlemede modelin yazdığı ve okuduğu biçim. Süreler: 1 2 4 8 16 32. Es: r.
 */
import { measureTicks } from '../model/duration';
import { newId } from '../model/id';
import type { Bar, DurBase, Meter, MusicEvent, Pitch, Step } from '../model/types';

const ACC: Record<string, number> = { '': 0, '#': 1, '##': 2, b: -1, bb: -2 };
const ACC_OUT: Record<number, string> = { 0: '', 1: '#', 2: '##', [-1]: 'b', [-2]: 'bb' };

export function pitchText(p: Pitch): string {
  return `${p.step}${ACC_OUT[p.alter] ?? ''}${p.octave}${p.aeu ? `[${p.aeu > 0 ? '+' : ''}${p.aeu}k]` : ''}`;
}

export function eventsText(events: MusicEvent[]): string {
  return events
    .map((e) => {
      const d = `/${e.dur.base}${'.'.repeat(e.dur.dots)}`;
      const t = e.tuplet ? `t${e.tuplet.num}` : '';
      if (e.kind === 'rest') return `r${d}${t}`;
      return `${e.pitches.map(pitchText).join('+')}${d}${t}${e.tieNext ? '~' : ''}`;
    })
    .join(' ');
}

const TOKEN = /^(r|(?:[A-G](?:##|#|bb|b)?-?\d)(?:\+[A-G](?:##|#|bb|b)?-?\d)*)\/(1|2|4|8|16|32)(\.{0,2})(~?)$/;

function parsePitch(s: string): Pitch {
  const m = /^([A-G])(##|#|bb|b)?(-?\d)$/.exec(s)!;
  return { step: m[1] as Step, alter: ACC[m[2] ?? ''], octave: Number(m[3]) };
}

/** Metni ölçü olaylarına çevirir; süre toplamı usule uymazsa Türkçe hata fırlatır. */
export function parseBar(text: string, meter: Meter): Bar {
  const toks = text.trim().split(/\s+/).filter(Boolean);
  if (!toks.length) throw new Error('Nota yok');
  if (toks.length > 64) throw new Error('Ölçüde çok fazla nota');
  const events: MusicEvent[] = [];
  let ticks = 0;
  for (const t of toks) {
    const m = TOKEN.exec(t);
    if (!m) throw new Error(`Okunamayan nota: "${t.slice(0, 20)}"`);
    const base = Number(m[2]) as DurBase;
    const dots = m[3].length as 0 | 1 | 2;
    const dur = { base, dots };
    const len = (1920 / base) * (dots === 1 ? 1.5 : dots === 2 ? 1.75 : 1);
    ticks += len;
    if (m[1] === 'r') events.push({ id: newId('r'), kind: 'rest', dur });
    else {
      const pitches = m[1].split('+').map(parsePitch);
      if (pitches.some((p) => p.octave < 0 || p.octave > 8)) throw new Error(`Perde aralık dışında: ${t}`);
      events.push({ id: newId('n'), kind: 'note', pitches, dur, ...(m[4] ? { tieNext: true } : {}) });
    }
  }
  const need = measureTicks(meter);
  if (Math.round(ticks) !== need) throw new Error(`Süreler ölçüyü tutmuyor (${Math.round(ticks)} / ${need} tick)`);
  return { events };
}
