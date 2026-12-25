/**
 * Notanın metin anlatımı: ekran okuyucu için Türkçe ölçü özeti ve doğal dille düzenleme için
 * modele giden kısa nota metni.
 */
import { eventsText } from '../command/notes';
import { keyAt, meterAt, tempoAt } from './changes';
import { pitchLabel, keyName } from './pitch';
import { staffNames } from './staves';
import { staffTranspose } from './calgi';
import type { MusicEvent, Project } from './types';
import { JUMP_TEXT } from '../render/mei';

const DUR: Record<number, string> = { 1: 'birlik', 2: 'ikilik', 4: 'dörtlük', 8: 'sekizlik', 16: 'on altılık', 32: 'otuz ikilik', 64: 'altmış dörtlük' };

function eventTr(e: MusicEvent): string {
  const d = `${DUR[e.dur.base] ?? ''}${e.dur.dots ? ' noktalı' : ''}${e.tuplet ? ' triole' : ''}`;
  const extra = [e.chord && `akor ${e.chord}`, e.kind === 'note' && e.lyric && `söz “${e.lyric}”`, e.dyn, e.kind === 'note' && e.tieNext && 'bağlı']
    .filter(Boolean)
    .join(', ');
  const body = e.kind === 'rest' ? `es ${d}` : `${e.pitches.map((x) => pitchLabel(x)).join(' ve ')} ${d}`;
  return extra ? `${body} (${extra})` : body;
}

/** Ekran okuyucu için ölçü özeti: "3. ölçü: Do4 dörtlük, Re4 sekizlik…" (çok porteli eserde porte adıyla). */
export function measureSummary(p: Project, bar: number): string {
  const names = staffNames(p);
  const meta = p.measures[bar];
  const head = [
    `${bar + 1}. ölçü`,
    meta?.rehearsal && `prova ${meta.rehearsal}`,
    meta?.meter && `usul ${meta.meter.count}/${meta.meter.unit}`,
    meta?.key && `ton ${keyName(meta.key)}`,
    meta?.tempo && `tempo ${meta.tempo}`,
    meta?.note && `not: ${meta.note}`,
  ]
    .filter(Boolean)
    .join(', ');
  const staves = p.staves.map((s, si) => {
    const evs = s.voices[0].bars[bar]?.events ?? [];
    const allRest = evs.every((e) => e.kind === 'rest');
    const txt = allRest ? 'boş' : evs.map(eventTr).join(', ');
    return p.staves.length > 1 ? `${names[si]}: ${txt}` : txt;
  });
  const tail = [meta?.jump && JUMP_TEXT[meta.jump], meta?.right && meta.right !== 'single' && { double: 'çift çizgi', end: 'bitiş', 'repeat-end': 'tekrar sonu', 'repeat-start': 'tekrar başı', 'repeat-both': 'iki yönlü tekrar' }[meta.right]]
    .filter(Boolean)
    .join(', ');
  return `${head}: ${staves.join('; ')}${tail ? `. ${tail}` : ''}.`;
}

/** Modele giden kısa anlatım (ölçü başına bir satır). Çok uzunsa sondan kısaltılır. */
export function scoreText(p: Project, maxChars = 60_000): string {
  const names = staffNames(p);
  const head = [
    `title: ${p.title}`,
    `composer: ${p.composer}`,
    `key: ${keyName(p.key)} (fifths ${p.key.fifths}, ${p.key.mode})`,
    `meter: ${p.meter.count}/${p.meter.unit}`,
    `tempo: ${p.tempo}`,
    `staves: ${names.map((n, i) => `${i + 1}=${n} (${p.staves[i].clef} clef${staffTranspose(p.staves[i]) ? `, transposing instrument: written = sounding ${staffTranspose(p.staves[i]) > 0 ? '+' : ''}${staffTranspose(p.staves[i])} semitones; pitches below are sounding (concert)` : ''})`).join(', ')}`,
    `measures: ${p.measures.length}`,
    `system: ${p.system === 'aeu' ? 'Turkish makam (AEU koma accidentals, [+Nk] = N commas)' : 'western'}`,
  ].join('\n');
  const lines: string[] = [];
  let size = head.length;
  for (let b = 0; b < p.measures.length; b++) {
    const m = p.measures[b];
    const marks = [
      m.meter && `meter ${m.meter.count}/${m.meter.unit}`,
      m.key && `key ${m.key.fifths}${m.key.mode === 'minor' ? 'm' : ''}`,
      m.tempo && `tempo ${m.tempo}`,
      m.rehearsal && `rehearsal ${m.rehearsal}`,
      m.left === 'repeat-start' && 'repeat-start',
      m.right !== 'single' && `right ${m.right}`,
      m.ending && `ending ${m.ending}`,
      m.sign,
      m.jump,
      m.note && `note "${m.note}"`,
    ].filter(Boolean);
    const staves = p.staves.map((s, si) => {
      const evs = s.voices[0].bars[b]?.events ?? [];
      const ann = evs
        .map((e, i) => [e.chord && `chord ${e.chord}@${i + 1}`, e.dyn && `${e.dyn}@${i + 1}`, e.kind === 'note' && e.lyric && `lyric "${e.lyric}"@${i + 1}`].filter(Boolean).join(' '))
        .filter(Boolean)
        .join(' ');
      return `${p.staves.length > 1 ? `s${si + 1}: ` : ''}${eventsText(evs)}${ann ? ` {${ann}}` : ''}`;
    });
    const line = `m${b + 1} [${meterAt(p, b).count}/${meterAt(p, b).unit}${b === 0 || m.key ? `, ${keyName(keyAt(p, b))}` : ''}${b === 0 || m.tempo ? `, ♩=${tempoAt(p, b)}` : ''}]${marks.length ? ` (${marks.join(', ')})` : ''} ${staves.join(' | ')}`;
    if (size + line.length > maxChars) {
      lines.push(`… (${p.measures.length - b} more measures omitted)`);
      break;
    }
    lines.push(line);
    size += line.length + 1;
  }
  return `${head}\n${lines.join('\n')}`;
}
