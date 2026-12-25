/**
 * MusicXML 4.0 (partwise) yazma ve okuma. Finale, Sibelius, MuseScore ile alışveriş için.
 * Tek porte, piyano ya da partisyon (her porte ayrı parti); porte başına iki sese kadar (<backup>).
 * Akor sembolleri, kıta kıta sözler, bağlar ve yaylar, tupletler, süsleme notaları, süslemeler, tremolo, glissando,
 * çatal, nota üstü yazı, parmak numarası, prova harfi, eser içinde usul/ton/tempo değişimi, tekrar ve bitiş çizgileri,
 * volta, segno/coda ve yönlendirmeler, artikülasyon, dinamik, Türk müziği koma işaretleri (SMuFL adlarıyla).
 */
import { beamGroups } from '../model/beams';
import { parseChord } from '../model/chords';
import { durationTicks, eventTicks, measureTicks, splitInMeasure, TICKS_PER_QUARTER } from '../model/duration';
import { emptyBar, newMeasureMeta, note, rest } from '../model/factory';
import { newId } from '../model/id';
import { AEU_ACCIDENTALS, aeuInfo, keyAlter, KOMA_SEMITONES } from '../model/pitch';
import { JUMP_TEXT } from '../render/mei';
import { keysOf, metersOf, sameKey, sameMeter } from '../model/changes';
import type { Artic, Bar, Barline, Clef, Dynamic, DurBase, Duration, Grace, Jump, KeySig, MeasureMeta, Meter, MusicEvent, NoteEvent, Ornament, Pitch, Project, Staff, Step, TupletRef } from '../model/types';
import { calgiById, guessCalgi, musicXmlTranspose, staffTranspose } from '../model/calgi';
import { transposeProject } from '../model/transpose';
import { createProject } from '../model/factory';
import { layoutOf, staffNames } from '../model/staves';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TYPE: Record<DurBase, string> = { 1: 'whole', 2: 'half', 4: 'quarter', 8: 'eighth', 16: '16th', 32: '32nd', 64: '64th' };
const BASE: Record<string, DurBase> = Object.fromEntries(Object.entries(TYPE).map(([k, v]) => [v, Number(k) as DurBase]));
const ACC: Record<number, string> = { [-2]: 'flat-flat', [-1]: 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };

/** Yaygın <kind> değerleri → sembol eki (başka programlardan gelen dosyalar için). */
const KIND_SUFFIX: Record<string, string> = {
  major: '', minor: 'm', dominant: '7', 'major-seventh': 'maj7', 'minor-seventh': 'm7', diminished: 'dim',
  'diminished-seventh': 'dim7', augmented: 'aug', 'half-diminished': 'm7b5', 'suspended-fourth': 'sus4',
  'suspended-second': 'sus2', 'major-sixth': '6', 'minor-sixth': 'm6', 'dominant-ninth': '9', 'major-ninth': 'maj9',
  'minor-ninth': 'm9', 'major-minor': 'mMaj7', 'dominant-11th': '11', 'dominant-13th': '13', power: '5',
};

function harmonyXml(symbol: string): string {
  const c = parseChord(symbol);
  if (!c) return `<harmony><root><root-step>C</root-step></root><kind text="${esc(symbol)}">none</kind></harmony>`;
  const root = `<root><root-step>${c.root.step}</root-step>${c.root.alter ? `<root-alter>${c.root.alter}</root-alter>` : ''}</root>`;
  const bass = c.bass ? `<bass><bass-step>${c.bass.step}</bass-step>${c.bass.alter ? `<bass-alter>${c.bass.alter}</bass-alter>` : ''}</bass>` : '';
  return `<harmony>${root}<kind text="${esc(c.text)}">${c.kind}</kind>${bass}</harmony>`;
}

type PlainArtic = 'stacc' | 'ten' | 'acc' | 'marc';
const ARTIC_XML: Record<PlainArtic, string> = { stacc: 'staccato', ten: 'tenuto', acc: 'accent', marc: 'strong-accent' };
const XML_ARTIC: Record<string, Artic> = Object.fromEntries(Object.entries(ARTIC_XML).map(([k, v]) => [v, k as Artic]));
/** Yaylı teknikleri MusicXML'de <technical> içindedir. */
const TECH_XML: Record<'down' | 'up' | 'harm', string> = { down: 'down-bow', up: 'up-bow', harm: 'harmonic' };
const XML_TECH: Record<string, Artic> = Object.fromEntries(Object.entries(TECH_XML).map(([k, v]) => [v, k as Artic]));
const ORN_XML: Record<Ornament, string> = { tr: 'trill-mark', mord: 'mordent', turn: 'turn' };
const XML_ORN: Record<string, Ornament> = Object.fromEntries(Object.entries(ORN_XML).map(([k, v]) => [v, k as Ornament]));

function keyXml(k: KeySig): string {
  return `<key><fifths>${k.fifths}</fifths><mode>${k.mode}</mode></key>`;
}

function timeXml(m: Meter): string {
  const additive = m.unit >= 8 && m.groups.length > 1 && new Set(m.groups).size > 1;
  return `<time><beats>${additive ? m.groups.join('+') : m.count}</beats><beat-type>${m.unit}</beat-type></time>`;
}

/** İcracı notu MusicXML'de bu işaretle başlayan yazıdır (geri okurken ayırt edilir). */
const NOTE_MARK = '✎ ';

const tempoXml = (bpm: number) =>
  `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${bpm}</per-minute></metronome></direction-type><sound tempo="${bpm}"/></direction>`;

const wordsXml = (text: string, staff: string, extra = '') =>
  `<direction placement="above"><direction-type><words${extra}>${esc(text)}</words></direction-type>${staff}</direction>`;
const DYN_MARKS = new Set<Dynamic>(['pp', 'p', 'mp', 'mf', 'f', 'ff', 'sfz', 'fp']);

/** Yönlendirmelerin MusicXML <sound> öznitelikleri (çalma için). */
const JUMP_SOUND: Record<Jump, string> = {
  fine: 'fine="yes"',
  dc: 'dacapo="yes"',
  'dc-fine': 'dacapo="yes"',
  'dc-coda': 'dacapo="yes"',
  ds: 'dalsegno="s1"',
  'ds-fine': 'dalsegno="s1"',
  'ds-coda': 'dalsegno="s1"',
  'to-coda': 'tocoda="c1"',
};

function barlineXml(loc: 'left' | 'right', style: Barline | 'repeat-start-left' | 'none', ending?: { number: number; type: 'start' | 'stop' | 'discontinue' }): string {
  const end = ending ? `<ending number="${ending.number}" type="${ending.type}">${ending.type === 'start' ? `${ending.number}.` : ''}</ending>` : '';
  const bar = (b: string) => `<barline location="${loc}">${b ? `<bar-style>${b}</bar-style>` : ''}${end}`;
  switch (style) {
    case 'double':
      return `${bar('light-light')}</barline>`;
    case 'end':
      return `${bar('light-heavy')}</barline>`;
    case 'repeat-end':
    case 'repeat-both':
      return `${bar('light-heavy')}<repeat direction="backward"/></barline>`;
    case 'repeat-start-left':
      return `${bar('heavy-light')}<repeat direction="forward"/></barline>`;
    default:
      return end ? `${bar('')}</barline>` : '';
  }
}

/** Perde + gösterilecek değiştirici (ölçü içi takip ve koma işaretleri dahil). */
function pitchXml(pt: Pitch, seen: Map<string, string>, fifths: number): { pitch: string; acc: string } {
  const key = `${pt.step}${pt.octave}`;
  const value = pt.aeu ? `k${pt.aeu}` : String(pt.alter);
  const cur = seen.get(key) ?? String(keyAlter(pt.step, fifths));
  seen.set(key, value);
  const aeu = aeuInfo(pt.aeu);
  const alter = aeu ? Math.round(pt.aeu! * KOMA_SEMITONES * 1000) / 1000 : pt.alter;
  const pitch = `<pitch><step>${pt.step}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${pt.octave}</octave></pitch>`;
  if (value === cur) return { pitch, acc: '' };
  return { pitch, acc: aeu ? `<accidental smufl="${aeu.smufl}">other</accidental>` : `<accidental>${ACC[pt.alter]}</accidental>` };
}

/** Bir partinin ölçüleri (partinin bütün porteleri). */
function transposeXml(shift: number): string {
  const t = musicXmlTranspose(shift);
  return `<transpose><diatonic>${t.diatonic}</diatonic><chromatic>${t.chromatic}</chromatic>${t.octave ? `<octave-change>${t.octave}</octave-change>` : ''}</transpose>`;
}

/** `shift`: partinin yazılı perde kayması; perdeler yazılı perdeyle, <transpose> ile birlikte yazılır. */
function measuresXml(p: Project, withTempo = true, shift = 0): string {
  const meters = metersOf(p);
  const keys = keysOf(p);
  const nStaves = p.staves.length;
  const out: string[] = [];
  const state = p.staves.map((st) => st.voices.map(() => ({ tieIn: false, lyricOpen: [false, false, false], glissIn: false })));
  p.measures.forEach((meta, i) => {
    const m = meters[i];
    const M = measureTicks(m);
    const fifths = keys[i].fifths;
    const parts: string[] = [];
    const prevEnding = p.measures[i - 1]?.ending;
    const nextEnding = p.measures[i + 1]?.ending;
    const endingStart = meta.ending && prevEnding !== meta.ending ? { number: meta.ending, type: 'start' as const } : undefined;
    const isRepeatStart = meta.left === 'repeat-start' || meta.right === ('repeat-start' as Barline);
    if (isRepeatStart || endingStart) parts.push(barlineXml('left', isRepeatStart ? 'repeat-start-left' : 'none', endingStart));
    if (i === 0) {
      const clefs = p.staves
        .map(
          (st, si) =>
            `<clef${nStaves > 1 ? ` number="${si + 1}"` : ''}>${st.clef === 'F' ? '<sign>F</sign><line>4</line>' : st.clef === 'C' ? '<sign>C</sign><line>3</line>' : '<sign>G</sign><line>2</line>'}</clef>`,
        )
        .join('');
      parts.push(
        `<attributes><divisions>${TICKS_PER_QUARTER}</divisions>${keyXml(p.key)}${timeXml(m)}` +
          `${nStaves > 1 ? `<staves>${nStaves}</staves>` : ''}${clefs}${shift ? transposeXml(shift) : ''}</attributes>`,
      );
      if (withTempo) parts.push(tempoXml(p.tempo));
    } else if (meta.key || meta.meter) {
      parts.push(`<attributes>${meta.key ? keyXml(meta.key) : ''}${meta.meter ? timeXml(meta.meter) : ''}</attributes>`);
    }
    if (i > 0 && meta.tempo && withTempo) parts.push(tempoXml(meta.tempo));
    if (meta.rehearsal) parts.push(`<direction placement="above"><direction-type><rehearsal>${esc(meta.rehearsal)}</rehearsal></direction-type></direction>`);
    if (meta.note && withTempo) parts.push(wordsXml(`${NOTE_MARK}${meta.note}`, '', ' font-style="italic"'));
    if (meta.sign === 'segno') parts.push('<direction placement="above"><direction-type><segno/></direction-type><sound segno="s1"/></direction>');
    if (meta.sign === 'coda') parts.push('<direction placement="above"><direction-type><coda/></direction-type><sound coda="c1"/></direction>');

    let first = true;
    p.staves.forEach((st, si) => st.voices.forEach((vc, vi) => {
      const S = si + 1;
      const voiceNo = si * 4 + 1 + vi;
      const staffTag = nStaves > 1 ? `<staff>${S}</staff>` : '';
      const dirStaff = nStaves > 1 ? `<staff>${S}</staff>` : '';
      const bar = vc.bars[i] ?? emptyBar(m);
      // İkinci ses yalnız içinde nota olan ölçülerde yazılır.
      if (vi > 0 && !bar.events.some((e) => e.kind === 'note')) return;
      if (!first) parts.push(`<backup><duration>${M}</duration></backup>`);
      first = false;
      const stt = state[si][vi];
      const seen = new Map<string, string>();
      const groups = beamGroups(bar, m);
      const beamOf = new Map<number, string>();
      for (const g of groups) g.forEach((idx, k) => beamOf.set(idx, k === 0 ? 'begin' : k === g.length - 1 ? 'end' : 'continue'));
      const fullRest = bar.events.every((e) => e.kind === 'rest' && !e.chord && !e.artic && !e.dyn) && bar.events.length > 0;
      if (fullRest) {
        parts.push(`<note><rest measure="yes"/><duration>${M}</duration><voice>${voiceNo}</voice>${staffTag}</note>`);
        stt.tieIn = false;
        return;
      }
      bar.events.forEach((e, idx) => {
        if (e.chord && si === 0 && vi === 0) parts.push(harmonyXml(e.chord));
        if (e.dyn) {
          const dt = DYN_MARKS.has(e.dyn) ? `<dynamics><${e.dyn}/></dynamics>` : `<words>${e.dyn === 'cresc' ? 'cresc.' : 'dim.'}</words>`;
          parts.push(`<direction placement="below"><direction-type>${dt}</direction-type>${dirStaff}</direction>`);
        }
        if (e.hairpin) {
          const w = e.hairpin === 'cresc' ? 'crescendo' : e.hairpin === 'dim' ? 'diminuendo' : 'stop';
          parts.push(`<direction placement="below"><direction-type><wedge type="${w}"/></direction-type>${dirStaff}</direction>`);
        }
        if (e.text) parts.push(wordsXml(e.text, dirStaff));
        const dur = eventTicks(e);
        const type = `<type>${TYPE[e.dur.base]}</type>${'<dot/>'.repeat(e.dur.dots)}`;
        const tm = e.tuplet ? `<time-modification><actual-notes>${e.tuplet.num}</actual-notes><normal-notes>${e.tuplet.numbase}</normal-notes></time-modification>` : '';
        const prevT = bar.events[idx - 1]?.tuplet?.id;
        const nextT = bar.events[idx + 1]?.tuplet?.id;
        const tupNot = e.tuplet
          ? prevT !== e.tuplet.id
            ? '<tuplet type="start" bracket="yes"/>'
            : nextT !== e.tuplet.id
              ? '<tuplet type="stop"/>'
              : ''
          : '';
        const arts = (e.artic ?? []).filter((a): a is PlainArtic => a in ARTIC_XML).map((a) => `<${ARTIC_XML[a]}/>`).join('');
        const nn = e.kind === 'note' ? e : undefined;
        const techs =
          (e.artic ?? []).filter((a): a is 'down' | 'up' | 'harm' => a in TECH_XML).map((a) => `<${TECH_XML[a]}/>`).join('') +
          (nn?.finger ? `<fingering>${esc(nn.finger)}</fingering>` : '');
        const orns = (nn?.ornament ? `<${ORN_XML[nn.ornament]}/>` : '') + (nn?.trem ? '<tremolo type="single">3</tremolo>' : '');
        const marks =
          `${arts ? `<articulations>${arts}</articulations>` : ''}${techs ? `<technical>${techs}</technical>` : ''}${orns ? `<ornaments>${orns}</ornaments>` : ''}` +
          `${e.artic?.includes('ferm') ? '<fermata type="upright"/>' : ''}${e.slur ? `<slur type="${e.slur}" number="1"/>` : ''}`;
        const beam = beamOf.has(idx) ? `<beam number="1">${beamOf.get(idx)}</beam>` : '';
        if (e.kind === 'rest') {
          stt.tieIn = false;
          const not = tupNot + marks;
          parts.push(`<note><rest/><duration>${dur}</duration><voice>${voiceNo}</voice>${type}${tm}${staffTag}${not ? `<notations>${not}</notations>` : ''}</note>`);
          return;
        }
        const n = e as NoteEvent;
        const ties = `${stt.tieIn ? '<tie type="stop"/>' : ''}${n.tieNext ? '<tie type="start"/>' : ''}`;
        const tied = `${stt.tieIn ? '<tied type="stop"/>' : ''}${n.tieNext ? '<tied type="start"/>' : ''}`;
        const gl = `${stt.glissIn ? '<glissando type="stop"/>' : ''}${n.gliss ? '<glissando type="start" line-type="solid"/>' : ''}`;
        stt.glissIn = !!n.gliss;
        let lyric = '';
        [n.lyric, ...(n.verses ?? [])].forEach((ly, vn) => {
          if (!ly) return;
          const cont = ly.endsWith('-');
          const text = cont ? ly.slice(0, -1) : ly;
          const syl = stt.lyricOpen[vn] ? (cont ? 'middle' : 'end') : cont ? 'begin' : 'single';
          lyric += `<lyric number="${vn + 1}"><syllabic>${syl}</syllabic><text>${esc(text)}</text></lyric>`;
          stt.lyricOpen[vn] = cont;
        });
        for (const g of n.graces ?? [])
          g.pitches.forEach((pt, k) => {
            const { pitch, acc } = pitchXml(pt, seen, fifths);
            parts.push(
              `<note><grace${g.slash ? ' slash="yes"' : ''}/>${k > 0 ? '<chord/>' : ''}${pitch}<voice>${voiceNo}</voice><type>${g.slash ? 'eighth' : '16th'}</type>${acc}${staffTag}</note>`,
            );
          });
        n.pitches.forEach((pt, k) => {
          const { pitch, acc } = pitchXml(pt, seen, fifths);
          const inner = `${tied}${k === 0 ? tupNot + marks + gl : ''}`;
          const notations = inner ? `<notations>${inner}</notations>` : '';
          parts.push(
            `<note>${k > 0 ? '<chord/>' : ''}${pitch}<duration>${dur}</duration>${ties}<voice>${voiceNo}</voice>${type}${acc}${tm}${staffTag}${k === 0 ? beam : ''}${notations}${k === 0 ? lyric : ''}</note>`,
          );
        });
        stt.tieIn = !!n.tieNext;
      });
    }));
    if (meta.jump) {
      parts.push(`<direction placement="above"><direction-type><words font-style="italic" font-weight="bold">${JUMP_TEXT[meta.jump]}</words></direction-type><sound ${JUMP_SOUND[meta.jump]}/></direction>`);
    }
    const endingStop = meta.ending && nextEnding !== meta.ending
      ? { number: meta.ending, type: meta.right === 'repeat-end' || meta.right === 'repeat-both' ? ('stop' as const) : ('discontinue' as const) }
      : undefined;
    parts.push(barlineXml('right', meta.right, endingStop));
    out.push(`<measure number="${i + 1}">${parts.join('')}</measure>`);
  });
  return out.join('');
}

/**
 * MusicXML 4.0. Tek porte ve piyano tek partidir (piyano: iki porteli); topluluk partisyonunda her porte
 * ayrı partidir (adıyla) — MuseScore vb. programlarda partiler ayrı çalgı olarak açılır.
 */
export function toMusicXml(p: Project, shifts: number[] = p.staves.map(staffTranspose)): string {
  const ensemble = layoutOf(p) === 'ensemble';
  const names = staffNames(p);
  // Transpoze eden çalgı: parti yazılı perdeyle ve <transpose> ile yazılır (MuseScore, Sibelius, Finale böyle bekler).
  const written = (staves: Staff[], s: number) => (s ? transposeProject({ ...p, staves }, s) : { ...p, staves });
  const solo = calgiById(p.staves[0].calgi);
  const partList = ensemble
    ? p.staves.map((_, i) => `<score-part id="P${i + 1}"><part-name>${esc(names[i])}</part-name></score-part>`).join('')
    : `<score-part id="P1"><part-name>${esc(solo && solo.id !== 'ozel' ? solo.name : p.title || 'Ezgi')}</part-name></score-part>`;
  const body = ensemble
    ? p.staves.map((st, i) => `<part id="P${i + 1}">${measuresXml(written([st], shifts[i] ?? 0), i === 0, shifts[i] ?? 0)}</part>`).join('\n')
    : `<part id="P1">${measuresXml(written(p.staves, shifts[0] ?? 0), true, shifts[0] ?? 0)}</part>`;
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
    '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
    '<score-partwise version="4.0">',
    `<work><work-title>${esc(p.title)}</work-title></work>`,
    `<identification>${p.composer ? `<creator type="composer">${esc(p.composer)}</creator>` : ''}<encoding><software>Nota Defteri</software></encoding></identification>`,
    `<part-list>${partList}</part-list>`,
    body,
    '</score-partwise>',
  ].join('\n');
}

// ---------- Okuma ----------

type El = Element;
const kids = (el: El, name: string): El[] => Array.from(el.childNodes).filter((n): n is El => n.nodeType === 1 && (n as El).nodeName === name);
const kid = (el: El, name: string): El | undefined => kids(el, name)[0];
const txt = (el: El | undefined, name?: string): string | undefined => {
  const t = name ? (el ? kid(el, name) : undefined) : el;
  return t?.textContent?.trim() ?? undefined;
};

function ticksToDuration(ticks: number): Duration {
  for (const base of [1, 2, 4, 8, 16, 32, 64] as DurBase[])
    for (const dots of [0, 1, 2] as const) if (durationTicks({ base, dots }) === ticks) return { base, dots };
  return { base: 4, dots: 0 };
}

export interface ImportReport {
  project: Project;
  /** Süresi usule uymayan ölçüler (1'den). Eksikler esle doldurulmuştur. */
  fixedBars: number[];
  warnings: string[];
}

/** MusicXML metnini okur. `parse`: DOMParser (tarayıcıda yerleşik; testte @xmldom/xmldom). */
export function fromMusicXml(xml: string, parse: (s: string) => Document = (s) => new DOMParser().parseFromString(s, 'application/xml')): ImportReport {
  const doc = parse(xml);
  const root = doc.documentElement;
  if (!root || root.nodeName !== 'score-partwise') throw new Error('Bu bir MusicXML (score-partwise) dosyası değil. Sıkıştırılmış .mxl dosyaları henüz açılamıyor.');
  const parts = kids(root, 'part');
  if (!parts.length) throw new Error('Dosyada parti yok');
  const title = txt(kid(root, 'work'), 'work-title') ?? txt(root, 'movement-title') ?? 'İçe aktarılan eser';
  const ident = kid(root, 'identification');
  const composer = ident ? (kids(ident, 'creator').find((c) => c.getAttribute('type') === 'composer')?.textContent?.trim() ?? '') : '';
  const partList = kid(root, 'part-list');
  const nameOf = new Map((partList ? kids(partList, 'score-part') : []).map((sp) => [sp.getAttribute('id') ?? '', txt(sp, 'part-name') ?? '']));
  const reads = parts.slice(0, MAX_PARTS).map((el) => readPart(el, title, composer));
  const warnings = [...new Set(reads.flatMap((r) => r.warnings))];
  if (parts.length > MAX_PARTS) warnings.push(`Dosyada ${parts.length} parti var; ilk ${MAX_PARTS} parti alındı.`);
  const fixedBars = [...new Set(reads.flatMap((r) => r.fixedBars))].sort((a, b) => a - b);
  // Transpoze eden çalgının partisi yazılı perdededir: konser perdesine çevrilir, çalgı porteye yazılır.
  const concert = reads.map((r, i) => {
    const pr = r.transpose ? transposeProject(r.project, -r.transpose) : r.project;
    // Tek partili dosyada parti adı çoğu kez eser adıdır: çalgı yalnız transpozeden çıkarılır.
    const guess = r.transpose || reads.length > 1 ? guessCalgi(nameOf.get(parts[i].getAttribute('id') ?? '') ?? '', r.transpose) : {};
    return { ...pr, staves: pr.staves.map((st) => ({ ...st, ...guess })) };
  });
  if (concert.length === 1) return { project: concert[0], fixedBars, warnings };
  // Partisyon: ölçü bilgileri ilk partiden; öbür partilerin porteleri ölçü sayısına uydurulur, parti adıyla eklenir.
  const base = concert[0];
  const meters = metersOf(base);
  const fit = (bars: Bar[]) => meters.map((m, i) => bars[i] ?? emptyBar(m));
  const staves = concert.flatMap((c, i) => {
    const name = nameOf.get(parts[i].getAttribute('id') ?? '') || `${i + 1}. parti`;
    return c.staves.map((st, k) => ({
      ...st,
      name: c.staves.length > 1 ? `${name} ${k + 1}` : name,
      voices: st.voices.map((v) => ({ ...v, bars: fit(v.bars) })),
    }));
  });
  return { project: { ...base, staves }, fixedBars, warnings };
}

/** Bir partide en çok bu kadar parti okunur (büyük orkestra partisyonları telefonda ağırlaşır). */
const MAX_PARTS = 16;

interface PartRead {
  project: Project;
  fixedBars: number[];
  warnings: string[];
  /** Partinin yazılı perde kayması (yazılan − duyulan, yarım ton); <transpose> yoksa 0. */
  transpose: number;
}

function readPart(part: El, title: string, composer: string): PartRead {
  const warnings: string[] = [];
  let transpose = 0;
  let divisions = 1;
  let meter: Meter = { count: 4, unit: 4, groups: [1, 1, 1, 1] };
  let fifths = 0;
  let mode: 'major' | 'minor' = 'major';
  const clefs: Clef[] = ['G'];
  let nStaves = 1;
  let tempo = 90;
  const metas: MeasureMeta[] = [];
  /** barsByStaff[porte][ölçü] */
  const barsByStaff: Bar[][] = [[], []];
  /** İkinci sesler (porte başına). */
  const second: Bar[][] = [[], []];
  let pendingChord: string | undefined;
  const pendingDyn: (Dynamic | undefined)[] = [];
  const pendingHairpin: (MusicEvent['hairpin'] | undefined)[] = [];
  const pendingText: (string | undefined)[] = [];
  const pendingGraces: Grace[][] = [[], []];
  /** Porte başına seslerin sırası (MusicXML ses numarası → 0 / 1). En çok iki ses alınır. */
  const voicesOf = new Map<number, string[]>();
  const tuplets: (TupletRef | undefined)[] = [];
  let curMeter: Meter | null = null;
  let curKey: KeySig | null = null;
  let curTempo: number | null = null;
  const meterOfBar: Meter[] = [];
  let dropped = false;
  let openEnding: number | undefined;
  const jumpByText = new Map(Object.entries(JUMP_TEXT).map(([k, v]) => [v.toLowerCase(), k as Jump]));
  const aeuBySmufl = new Map(AEU_ACCIDENTALS.map((a) => [a.smufl, a.aeu]));
  const staffOfEl = (el: El) => Math.max(0, Math.min(1, Number(txt(el, 'staff') ?? 1) - 1));

  kids(part, 'measure').forEach((mEl, mi) => {
    const meta = newMeasureMeta();
    if (openEnding) meta.ending = openEnding;
    const events: MusicEvent[][][] = [
      [[], []],
      [[], []],
    ];
    for (const el of Array.from(mEl.childNodes).filter((n): n is El => n.nodeType === 1)) {
      switch (el.nodeName) {
        case 'attributes': {
          const d = txt(el, 'divisions');
          if (d) divisions = Number(d);
          const key = kid(el, 'key');
          if (key) {
            const k: KeySig = { fifths: Number(txt(key, 'fifths') ?? 0), mode: txt(key, 'mode') === 'minor' ? 'minor' : 'major' };
            if (mi === 0) {
              fifths = k.fifths;
              mode = k.mode;
            } else if (curKey && !sameKey(k, curKey)) meta.key = k;
            curKey = k;
          }
          const time = kid(el, 'time');
          if (time) {
            const beats = txt(time, 'beats') ?? '4';
            const unit = Number(txt(time, 'beat-type') ?? 4);
            const groups = beats.split('+').map(Number);
            const count = groups.reduce((a, b) => a + b, 0);
            const next: Meter = {
              count,
              unit,
              groups: groups.length > 1 ? groups : unit >= 8 && count % 3 === 0 ? Array(count / 3).fill(3) : Array(count).fill(1),
            };
            if (mi === 0) meter = next;
            else if (curMeter && !sameMeter(next, curMeter)) meta.meter = next;
            curMeter = next;
          }
          const tr = kid(el, 'transpose');
          if (tr && mi === 0) {
            // MusicXML: duyulan = yazılan + chromatic + 12 × octave-change.
            const c = Number(txt(tr, 'chromatic') ?? 0);
            const o = Number(txt(tr, 'octave-change') ?? 0);
            if (Number.isFinite(c) && Number.isFinite(o)) transpose = -(c + 12 * o) || 0;
          }
          const st = txt(el, 'staves');
          if (st && mi === 0) {
            nStaves = Math.min(2, Math.max(1, Number(st)));
            if (Number(st) > 2) warnings.push(`Dosyada ${st} porte var; ilk ikisi alındı.`);
          }
          if (mi === 0)
            for (const c of kids(el, 'clef')) {
              const n = Math.max(1, Number(c.getAttribute('number') ?? 1)) - 1;
              const sign = txt(c, 'sign');
              if (n < 2) clefs[n] = sign === 'F' ? 'F' : sign === 'C' ? 'C' : 'G';
            }
          break;
        }
        case 'direction': {
          const s0 = kid(el, 'sound');
          if (s0?.getAttribute('tempo')) {
            const t = Math.round(Number(s0.getAttribute('tempo')));
            if (t > 0) {
              if (mi === 0) tempo = t;
              else if (t !== curTempo) meta.tempo = t;
              curTempo = t;
            }
          }
          const si = staffOfEl(el);
          for (const dt of kids(el, 'direction-type')) {
            if (kid(dt, 'segno')) meta.sign = 'segno';
            if (kid(dt, 'coda')) meta.sign = 'coda';
            const reh = txt(dt, 'rehearsal');
            if (reh) meta.rehearsal = reh;
            const wedge = kid(dt, 'wedge')?.getAttribute('type');
            if (wedge) pendingHairpin[si] = wedge === 'crescendo' ? 'cresc' : wedge === 'diminuendo' ? 'dim' : 'stop';
            const dyn = kid(dt, 'dynamics');
            const first = dyn ? Array.from(dyn.childNodes).find((n): n is El => n.nodeType === 1) : undefined;
            if (first && DYN_MARKS.has(first.nodeName as Dynamic)) pendingDyn[si] = first.nodeName as Dynamic;
            const raw = txt(dt, 'words');
            const words = raw?.toLowerCase();
            if (raw && words) {
              const j = jumpByText.get(words);
              if (raw.startsWith(NOTE_MARK.trim())) meta.note = raw.slice(NOTE_MARK.trim().length).trim();
              else if (j) meta.jump = j;
              else if (words === 'cresc.' || words === 'cresc') pendingDyn[si] = 'cresc';
              else if (words === 'dim.' || words === 'dim' || words.startsWith('decresc')) pendingDyn[si] = 'dim';
              else pendingText[si] = pendingText[si] ? `${pendingText[si]} ${raw}` : raw;
            }
          }
          if (!meta.jump && s0) {
            if (s0.getAttribute('fine')) meta.jump = 'fine';
            else if (s0.getAttribute('tocoda')) meta.jump = 'to-coda';
            else if (s0.getAttribute('dacapo') === 'yes') meta.jump = 'dc';
            else if (s0.getAttribute('dalsegno')) meta.jump = 'ds';
          }
          break;
        }
        case 'harmony': {
          const r = kid(el, 'root');
          const step = txt(r, 'root-step');
          if (!step) break;
          const alter = Number(txt(r, 'root-alter') ?? 0);
          const kindEl = kid(el, 'kind');
          const suffix = kindEl?.getAttribute('text') ?? KIND_SUFFIX[txt(kindEl) ?? 'major'] ?? '';
          const bassEl = kid(el, 'bass');
          const bs = txt(bassEl, 'bass-step');
          const ba = Number(txt(bassEl, 'bass-alter') ?? 0);
          const accS = (a: number) => (a > 0 ? '#'.repeat(a) : 'b'.repeat(-a));
          pendingChord = `${step}${accS(alter)}${suffix}${bs ? `/${bs}${accS(ba)}` : ''}`;
          break;
        }
        case 'barline': {
          const loc = el.getAttribute('location') ?? 'right';
          const style = txt(el, 'bar-style');
          const rep = kid(el, 'repeat')?.getAttribute('direction');
          const endEl = kid(el, 'ending');
          if (endEl) {
            const num = Number.parseInt(endEl.getAttribute('number') ?? '1', 10) || 1;
            const type = endEl.getAttribute('type');
            if (type === 'start') {
              meta.ending = num;
              openEnding = num;
            } else openEnding = undefined;
          }
          if (loc === 'left' && rep === 'forward') meta.left = 'repeat-start';
          if (loc === 'right') {
            if (rep === 'backward') meta.right = 'repeat-end';
            else if (style === 'light-heavy') meta.right = 'end';
            else if (style === 'light-light') meta.right = 'double';
          }
          break;
        }
        case 'note': {
          if (kid(el, 'cue')) break;
          const si = staffOfEl(el);
          if (si >= nStaves) break;
          const voice = txt(el, 'voice') ?? '1';
          const vs = voicesOf.get(si) ?? [];
          if (!vs.includes(voice)) vs.push(voice);
          voicesOf.set(si, vs);
          const vi = vs.indexOf(voice);
          if (vi > 1) {
            dropped = true;
            break; // porte başına en çok iki ses
          }
          const evs = events[si][vi];
          const isChord = !!kid(el, 'chord');
          const graceEl = kid(el, 'grace');
          const pitchEl = kid(el, 'pitch');
          let pitch: Pitch | null = null;
          if (pitchEl) {
            const step = (txt(pitchEl, 'step') ?? 'C') as Step;
            const octave = Number(txt(pitchEl, 'octave') ?? 4);
            const accEl = kid(el, 'accidental');
            const aeu = accEl ? aeuBySmufl.get(accEl.getAttribute('smufl') ?? '') : undefined;
            const alterRaw = Number(txt(pitchEl, 'alter') ?? 0);
            if (aeu) pitch = { step, octave, alter: 0, aeu };
            else if (Math.abs(alterRaw - Math.round(alterRaw)) > 0.01) {
              // Koma değeri ama işaret adı yok: en yakın AEU değiştiricisi.
              const k = Math.round(alterRaw / KOMA_SEMITONES);
              const best = AEU_ACCIDENTALS.reduce((a, b) => (Math.abs(b.aeu - k) < Math.abs(a.aeu - k) ? b : a));
              pitch = { step, octave, alter: 0, aeu: best.aeu };
            } else pitch = { step, octave, alter: Math.round(alterRaw) };
          }
          if (graceEl) {
            if (!pitch || vi > 0) break;
            const gs = pendingGraces[si];
            if (isChord && gs.length) gs[gs.length - 1].pitches.push(pitch);
            else gs.push({ pitches: [pitch], ...(graceEl.getAttribute('slash') === 'yes' ? { slash: true } : {}) });
            break;
          }
          if (isChord && pitch) {
            const prev = evs[evs.length - 1];
            if (prev?.kind === 'note') prev.pitches.push(pitch);
            break;
          }
          const ticks = Math.round((Number(txt(el, 'duration') ?? 0) * TICKS_PER_QUARTER) / divisions);
          const typeName = txt(el, 'type');
          if (!typeName && ticks <= 0) break; // süresiz/bozuk nota
          const dots = kids(el, 'dot').length as 0 | 1 | 2;
          const restEl = kid(el, 'rest');
          let dur: Duration = typeName && BASE[typeName] ? { base: BASE[typeName], dots } : ticksToDuration(ticks);
          // Tam ölçü esi: süreyi usule göre böl.
          if (restEl?.getAttribute('measure') === 'yes' || (restEl && !typeName)) {
            evs.push(...emptyBar(curMeter ?? meter).events);
            break;
          }
          const tmEl = kid(el, 'time-modification');
          let tuplet: TupletRef | undefined;
          const notations = kid(el, 'notations');
          const tupEls = notations ? kids(notations, 'tuplet') : [];
          if (tmEl) {
            const num = Number(txt(tmEl, 'actual-notes') ?? 3);
            const numbase = Number(txt(tmEl, 'normal-notes') ?? 2);
            const cur = tuplets[si];
            if (tupEls.some((t) => t.getAttribute('type') === 'start') || !cur || cur.num !== num) tuplets[si] = { id: newId('t'), num, numbase };
            tuplet = tuplets[si];
          } else tuplets[si] = undefined;
          if (!typeName && tuplet) dur = ticksToDuration((ticks * tuplet.num) / tuplet.numbase);
          const artic: Artic[] = [];
          const extra: Partial<NoteEvent> = {};
          let slur: MusicEvent['slur'];
          if (notations) {
            for (const a of kids(notations, 'articulations')) for (const x of Array.from(a.childNodes)) if (XML_ARTIC[x.nodeName]) artic.push(XML_ARTIC[x.nodeName]);
            for (const t of kids(notations, 'technical'))
              for (const x of Array.from(t.childNodes)) {
                if (XML_TECH[x.nodeName]) artic.push(XML_TECH[x.nodeName]);
                if (x.nodeName === 'fingering' && x.textContent?.trim()) extra.finger = x.textContent.trim();
              }
            for (const o of kids(notations, 'ornaments'))
              for (const x of Array.from(o.childNodes)) {
                if (XML_ORN[x.nodeName]) extra.ornament = XML_ORN[x.nodeName];
                if (x.nodeName === 'tremolo' && (x as El).getAttribute('type') !== 'start' && (x as El).getAttribute('type') !== 'stop') extra.trem = true;
              }
            if (kid(notations, 'fermata')) artic.push('ferm');
            const sl = kids(notations, 'slur').map((x) => x.getAttribute('type'));
            if (sl.includes('start')) slur = 'start';
            else if (sl.includes('stop')) slur = 'stop';
            if ([...kids(notations, 'glissando'), ...kids(notations, 'slide')].some((x) => x.getAttribute('type') === 'start')) extra.gliss = true;
          }
          const common = {
            ...(tuplet ? { tuplet } : {}),
            ...(pendingChord && si === 0 && vi === 0 ? { chord: pendingChord } : {}),
            ...(artic.length ? { artic } : {}),
            ...(pendingDyn[si] ? { dyn: pendingDyn[si] } : {}),
            ...(pendingHairpin[si] ? { hairpin: pendingHairpin[si] } : {}),
            ...(pendingText[si] ? { text: pendingText[si] } : {}),
            ...(slur ? { slur } : {}),
          };
          if (restEl || !pitch) {
            evs.push(rest(dur, common));
          } else {
            const tieStart = kids(el, 'tie').some((t) => t.getAttribute('type') === 'start');
            const lyrics: string[] = [];
            for (const lyEl of kids(el, 'lyric')) {
              const num = Math.max(1, Number.parseInt(lyEl.getAttribute('number') ?? '1', 10) || 1);
              if (num > 4) continue;
              const syl = txt(lyEl, 'syllabic') ?? 'single';
              const text = kids(lyEl, 'text').map((t) => t.textContent ?? '').join('');
              lyrics[num - 1] = syl === 'begin' || syl === 'middle' ? `${text}-` : text;
            }
            const [lyric, ...verses] = Array.from(lyrics, (x) => x ?? '');
            const graces = vi === 0 && pendingGraces[si].length ? pendingGraces[si] : undefined;
            pendingGraces[si] = [];
            evs.push(
              note(pitch, dur, {
                ...common,
                ...extra,
                ...(tieStart ? { tieNext: true } : {}),
                ...(lyric ? { lyric } : {}),
                ...(verses.some(Boolean) ? { verses } : {}),
                ...(graces ? { graces } : {}),
              }),
            );
          }
          if (tupEls.some((t) => t.getAttribute('type') === 'stop')) tuplets[si] = undefined;
          if (si === 0 && vi === 0) pendingChord = undefined;
          pendingDyn[si] = undefined;
          pendingHairpin[si] = undefined;
          pendingText[si] = undefined;
          break;
        }
        default:
          break;
      }
    }
    metas.push(meta);
    meterOfBar.push(curMeter ?? meter);
    barsByStaff[0].push({ events: events[0][0] });
    barsByStaff[1].push({ events: events[1][0] });
    second[0].push({ events: events[0][1] });
    second[1].push({ events: events[1][1] });
  });
  if (dropped) warnings.push('Bir portede ikiden çok ses vardı; ilk iki ses alındı.');

  // Ölçü süresi denetimi: eksik kalan esle tamamlanır, fazlası bildirilir.
  const fixed = new Set<number>();
  const fill = (bars: Bar[], report: boolean) =>
    bars.forEach((b, i) => {
      const m = meterOfBar[i] ?? meter;
      const M = measureTicks(m);
      const t = b.events.reduce((a, e) => a + eventTicks(e), 0);
      if (t !== M && report) fixed.add(i + 1);
      if (t < M) for (const d of splitInMeasure(m, t, M - t)) b.events.push(rest(d));
    });
  barsByStaff.slice(0, nStaves).forEach((bars) => fill(bars, true));
  const hasSecond = second.map((bars) => bars.some((b) => b.events.some((e) => e.kind === 'note')));
  second.slice(0, nStaves).forEach((bars, si) => hasSecond[si] && fill(bars, false));
  const fixedBars = [...fixed].sort((a, b) => a - b);
  if (fixedBars.length) warnings.push(`Süresi tutmayan ölçüler: ${fixedBars.join(', ')}`);

  const n = Math.max(1, metas.length);
  const p = createProject({ title, composer, meter, clef: clefs[0], measures: n });
  const staves = Array.from({ length: nStaves }, (_, si) => ({
    id: newId('s'),
    clef: clefs[si] ?? (si === 0 ? 'G' : 'F'),
    voices: [
      { id: newId('v'), bars: barsByStaff[si].length ? barsByStaff[si] : p.staves[0].voices[0].bars },
      ...(hasSecond[si] ? [{ id: newId('v'), bars: second[si] }] : []),
    ],
  }));
  return {
    project: { ...p, key: { fifths, mode }, tempo, measures: metas.length ? metas : p.measures, staves },
    fixedBars,
    warnings,
    transpose,
  };
}
