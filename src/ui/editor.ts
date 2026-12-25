/**
 * Nota girişi komutları. Klavye kısayolları ve ekran klavyesi aynı komutlara çevrilir;
 * komutlar saf fonksiyondur (birim testleri tests/unit/editor.test.ts).
 */
import { rebarAll, setKeyChange, setMeterChange, setTempoChange } from '../model/changes';
import { transposeKey } from '../model/transpose';
import { staffKeyAt } from '../model/yazili';
import { clearMeasures, copyMeasures, deleteMeasures, duplicateMeasures, getClipboard, normRange, pasteMeasures, setClipboard, type Range } from '../model/clip';
import {
  changeDuration, clampPos, getEvent, insertMeasure, moveLeft, moveRight, nextRehearsal, setBarline, setDynamic, setEventText, setFinger, setHairpin,
  setKoma, setMeasureMark, setMeasureText, setOrnament, setPitches, setText, setVerse, toggleArtic, toggleGliss, toggleGrace, toggleSlur, toggleTie,
  toggleTrem, toRest, voiceOf, writeAt, writeTuplet, type Pos, type WriteSpec,
} from '../model/edit';
import { bottomLine, fromDiatonic, nearestOctave, stepPitch } from '../model/pitch';
import type { Artic, Barline, DurBase, Duration, Dynamic, Jump, KeySig, Meter, Ornament, Pitch, Project, Step } from '../model/types';

export interface EditorState {
  active: boolean;
  pos: Pos;
  pitch: Pitch;
  selected: boolean;
  dur: Duration;
  /** Az önce yazılan notanın konumu: + - = ona uygulanır ("f +" → Fa♯). İmleç oynayınca silinir. */
  last: Pos | null;
  /** Triole kipi: yazılan notalar triole grubu olur. */
  tuplet?: boolean;
  /** Ölçü seçimi (kopyala, yapıştır, sil…). Varken oklar seçimi genişletir, ▲▼ seçimi transpoze eder. */
  range?: Range | null;
}

export type Command =
  | { type: 'tap'; pos: Pos; pitch: Pitch; select: boolean }
  | { type: 'up' | 'down'; octave?: boolean }
  | { type: 'left' | 'right' }
  | { type: 'write' }
  | { type: 'letter'; step: Step }
  | { type: 'duration'; base: DurBase }
  | { type: 'dot' }
  | { type: 'rest' }
  | { type: 'accidental'; alter: 1 | -1 | 0 }
  | { type: 'delete' }
  | { type: 'tie' }
  | { type: 'escape' }
  | { type: 'addMeasure' }
  | { type: 'barline'; kind: Barline }
  | { type: 'rebar' }
  | { type: 'text'; field: 'chord' | 'lyric'; value: string }
  | { type: 'tuplet' }
  | { type: 'artic'; value: Artic }
  | { type: 'dynamic'; value: Dynamic }
  | { type: 'mark'; field: 'ending'; value: number }
  | { type: 'mark'; field: 'sign'; value: 'segno' | 'coda' }
  | { type: 'mark'; field: 'jump'; value: Jump }
  | { type: 'koma'; aeu: number }
  | { type: 'staff'; staff: number }
  | { type: 'slur' }
  | { type: 'hairpin'; value: 'cresc' | 'dim' | 'stop' }
  | { type: 'ornament'; value: Ornament }
  | { type: 'trem' }
  | { type: 'gliss' }
  | { type: 'grace'; dir: 1 | -1; slash: boolean }
  | { type: 'finger'; value: string }
  | { type: 'eventText'; value: string }
  | { type: 'verse'; verse: number; value: string }
  | { type: 'measureText'; field: 'rehearsal' | 'note'; value?: string }
  | { type: 'meterChange'; meter?: Meter }
  | { type: 'keyChange'; key?: KeySig }
  | { type: 'tempoChange'; tempo?: number }
  | { type: 'select' }
  | { type: 'selectTo'; bar: number }
  | { type: 'copy' }
  | { type: 'cut' }
  | { type: 'paste' }
  | { type: 'clearRange' }
  | { type: 'deleteRange' }
  | { type: 'duplicate' };

/** Tarifteki süre tuşları: 1 dörtlük · 2 ikilik · 3 birlik · 4 sekizlik · 5 on altılık · 6 otuz ikilik. */
export const DIGIT_DURATION: Record<string, DurBase> = { '1': 4, '2': 2, '3': 1, '4': 8, '5': 16, '6': 32 };

export function initialEditor(p: Project): EditorState {
  const clef = p.staves[0].clef;
  return {
    active: false,
    pos: { bar: 0, tick: 0 },
    pitch: fromDiatonic(bottomLine(clef) + 4, staffKeyAt(p, 0, 0).fifths), // orta çizgi
    selected: false,
    dur: { base: 4, dots: 0 },
    last: null,
  };
}

export interface Result {
  project: Project;
  ed: EditorState;
  /** Kullanıcıya gösterilecek kısa ileti (ör. "4 ölçü kopyalandı"). */
  message?: string;
}

function selectedNote(p: Project, ed: EditorState) {
  if (!ed.selected) return null;
  const hit = getEvent(p, ed.pos);
  return hit && hit.e.kind === 'note' ? hit.e : null;
}

const atEvent = (p: Project, pos: Pos) => getEvent(p, pos)?.e ?? null;

const KEEPS_LAST = new Set<Command['type']>([
  'write', 'letter', 'accidental', 'duration', 'dot', 'text', 'barline', 'tuplet', 'artic', 'dynamic', 'mark', 'koma',
  'slur', 'hairpin', 'ornament', 'trem', 'gliss', 'grace', 'finger', 'eventText', 'verse', 'measureText', 'meterChange', 'keyChange', 'tempoChange',
]);

/** Seçimi koruyan komutlar (öbürleri seçimi kapatır). */
const KEEPS_RANGE = new Set<Command['type']>(['up', 'down', 'left', 'right', 'select', 'selectTo', 'copy', 'paste', 'duplicate', 'artic', 'dynamic', 'hairpin', 'slur']);

/** Seçimdeki (imlecin portesindeki) tüm notaları basamakla kaydırır. */
function shiftRange(p: Project, staff: number, r: Range, delta: number): Project {
  return {
    ...p,
    staves: p.staves.map((s, si) =>
      si !== staff
        ? s
        : {
            ...s,
            voices: s.voices.map((v) => ({
              ...v,
              bars: v.bars.map((b, bi) =>
                bi < r.from || bi > r.to
                  ? b
                  : {
                      events: b.events.map((e) => {
                        if (e.kind !== 'note') return e;
                        const f = staffKeyAt(p, si, bi).fifths;
                        const mv = (x: Pitch) => stepPitch(x, delta, f);
                        return { ...e, pitches: e.pitches.map(mv), ...(e.graces ? { graces: e.graces.map((g) => ({ ...g, pitches: g.pitches.map(mv) })) } : {}) };
                      }),
                    },
              ),
            })),
          },
    ),
  };
}

/** İşaretin konacağı olay: seçili olay, yoksa az önce yazılan, yoksa imlecin üstündeki. */
function markTarget(p: Project, ed: EditorState): Pos | null {
  if (ed.selected && getEvent(p, ed.pos)) return ed.pos;
  if (ed.last && getEvent(p, ed.last)) return ed.last;
  return getEvent(p, ed.pos) ? ed.pos : null;
}

/** Normal ya da triole kipinde yazar. Triole ölçüye sığmazsa hiçbir şey yazılmaz. */
function put(p: Project, ed: EditorState, spec: WriteSpec): { project: Project; next: Pos } | null {
  return ed.tuplet ? writeTuplet(p, ed.pos, spec) : writeAt(p, ed.pos, spec);
}

export function apply(project: Project, ed0: EditorState, cmd: Command): Result {
  let r: Result;
  try {
    r = applyInner(project, ed0, cmd);
  } catch (e) {
    return { project, ed: ed0, message: `⚠ ${(e as Error).message}` };
  }
  if (!KEEPS_LAST.has(cmd.type) && r.ed.last) r = { ...r, ed: { ...r.ed, last: null } };
  if (!KEEPS_RANGE.has(cmd.type) && r.ed.range) r = { ...r, ed: { ...r.ed, range: null } };
  return r;
}

function rangeInner(project: Project, ed: EditorState, cmd: Command, r: Range): Result | null {
  const staff = ed.pos.staff ?? 0;
  const n = r.to - r.from + 1;
  const label = `${n} ölçü`;
  switch (cmd.type) {
    case 'up':
    case 'down':
      return { project: shiftRange(project, staff, r, (cmd.type === 'up' ? 1 : -1) * (cmd.octave ? 7 : 1)), ed };
    case 'left':
    case 'right': {
      // Seçimin ucu oynar.
      const to = Math.max(0, Math.min(project.measures.length - 1, ed.range!.to + (cmd.type === 'right' ? 1 : -1)));
      return { project, ed: { ...ed, range: { from: ed.range!.from, to }, pos: { ...ed.pos, bar: to, tick: 0 } } };
    }
    case 'copy':
      setClipboard(copyMeasures(project, r));
      return { project, ed, message: `${label} kopyalandı` };
    case 'cut':
      setClipboard(copyMeasures(project, r));
      return { project: clearMeasures(project, r), ed, message: `${label} kesildi` };
    case 'clearRange':
    case 'delete':
      return { project: clearMeasures(project, r), ed: { ...ed, selected: false } };
    case 'deleteRange': {
      const p = deleteMeasures(project, r);
      return { project: p, ed: { ...ed, pos: clampPos(p, { ...ed.pos, bar: r.from, tick: 0 }), selected: false }, message: `${label} silindi` };
    }
    case 'duplicate': {
      const d = duplicateMeasures(project, r);
      return { project: d.project, ed: { ...ed, range: d.range, pos: { ...ed.pos, bar: d.range.from, tick: 0 } }, message: `${label} çoğaltıldı` };
    }
    case 'artic':
    case 'dynamic':
    case 'hairpin':
    case 'slur': {
      // Seçimin tamamına: artikülasyon her notaya, dinamik/çatal/legato baştan sona.
      const v = voiceOf(project, staff).bars;
      const posOf = (bar: number, tick: number): Pos => (staff ? { bar, tick, staff } : { bar, tick });
      const notes: Pos[] = [];
      for (let b = r.from; b <= r.to; b++) {
        let t = 0;
        for (const e of v[b]?.events ?? []) {
          if (e.kind === 'note') notes.push(posOf(b, t));
          t += eventTicksOf(e);
        }
      }
      if (!notes.length) return { project, ed };
      let p = project;
      const first = notes[0];
      const last = notes[notes.length - 1];
      if (cmd.type === 'artic') for (const at of notes) p = toggleArtic(p, at, cmd.value);
      else if (cmd.type === 'dynamic') p = setDynamic(p, first, cmd.value);
      else if (cmd.type === 'hairpin' && cmd.value !== 'stop') {
        p = setHairpin(p, first, cmd.value);
        if (notes.length > 1) p = setHairpin(p, last, 'stop');
      } else if (cmd.type === 'slur' && notes.length > 1) {
        p = toggleSlur(p, first);
        p = toggleSlur(p, last);
      }
      return { project: p, ed };
    }
    default:
      return null;
  }
}

const eventTicksOf = (e: { dur: Duration; tuplet?: { num: number; numbase: number } }) => {
  const base = 1920 / e.dur.base;
  const dotted = e.dur.dots === 1 ? base * 1.5 : e.dur.dots === 2 ? base * 1.75 : base;
  return e.tuplet ? (dotted * e.tuplet.numbase) / e.tuplet.num : dotted;
};

function applyInner(project: Project, ed0: EditorState, cmd: Command): Result {
  const fifths = staffKeyAt(project, ed0.pos.staff ?? 0, ed0.pos.bar).fifths;
  if (ed0.range) {
    const r = rangeInner(project, ed0, cmd, normRange(ed0.range));
    if (r) return r;
  }
  // Kapalı imleç, yazmaya yönelik bir komutla açılır.
  const ed: EditorState = ed0.active || cmd.type === 'escape' ? ed0 : { ...ed0, active: true, pos: clampPos(project, ed0.pos) };
  const sel = selectedNote(project, ed);

  switch (cmd.type) {
    case 'tap': {
      const e = atEvent(project, cmd.pos);
      if (cmd.select && e?.kind === 'note')
        return { project, ed: { ...ed, active: true, pos: cmd.pos, selected: true, pitch: e.pitches[e.pitches.length - 1] } };
      return { project, ed: { ...ed, active: true, pos: cmd.pos, pitch: cmd.pitch, selected: false } };
    }
    case 'up':
    case 'down': {
      const delta = (cmd.type === 'up' ? 1 : -1) * (cmd.octave ? 7 : 1);
      if (sel) {
        const pitches = sel.pitches.map((x) => stepPitch(x, delta, fifths));
        return { project: setPitches(project, ed.pos, pitches), ed: { ...ed, pitch: pitches[pitches.length - 1] } };
      }
      return { project, ed: { ...ed, pitch: stepPitch(ed.pitch, delta, fifths) } };
    }
    case 'left':
    case 'right': {
      let p = project;
      let pos: Pos;
      if (cmd.type === 'right') ({ project: p, pos } = moveRight(project, ed.pos));
      else pos = moveLeft(project, ed.pos);
      if (ed.selected) {
        const e = atEvent(p, pos);
        if (e?.kind === 'note') return { project: p, ed: { ...ed, pos, selected: true, pitch: e.pitches[e.pitches.length - 1] } };
      }
      return { project: p, ed: { ...ed, pos, selected: false } };
    }
    case 'write': {
      const r = put(project, ed, { kind: 'note', pitches: [ed.pitch], dur: ed.dur });
      if (!r) return { project, ed };
      return { project: r.project, ed: { ...ed, pos: r.next, selected: false, last: ed.pos } };
    }
    case 'letter': {
      if (sel) {
        const pitch = nearestOctave(cmd.step, sel.pitches[0], fifths);
        return { project: setPitches(project, ed.pos, [pitch]), ed: { ...ed, pitch } };
      }
      const pitch = nearestOctave(cmd.step, ed.pitch, fifths);
      const r = put(project, ed, { kind: 'note', pitches: [pitch], dur: ed.dur });
      if (!r) return { project, ed: { ...ed, pitch } };
      return { project: r.project, ed: { ...ed, pitch, pos: r.next, selected: false, last: ed.pos } };
    }
    case 'duration': {
      const dur: Duration = { base: cmd.base, dots: 0 };
      if (ed.selected && atEvent(project, ed.pos)) return { project: changeDuration(project, ed.pos, dur), ed: { ...ed, dur } };
      return { project, ed: { ...ed, dur } };
    }
    case 'dot': {
      const e = ed.selected ? atEvent(project, ed.pos) : null;
      const base = e ? e.dur : ed.dur;
      const dur: Duration = { base: base.base, dots: base.dots ? 0 : 1 };
      if (base.base === 64 && dur.dots) return { project, ed };
      if (e) return { project: changeDuration(project, ed.pos, dur), ed: { ...ed, dur } };
      return { project, ed: { ...ed, dur } };
    }
    case 'rest': {
      if (sel) return { project: toRest(project, ed.pos), ed: { ...ed, selected: false } };
      const r = put(project, ed, { kind: 'rest', dur: ed.dur });
      if (!r) return { project, ed };
      return { project: r.project, ed: { ...ed, pos: r.next, selected: false } };
    }
    case 'accidental': {
      const shift = (x: Pitch): Pitch => ({ step: x.step, octave: x.octave, alter: cmd.alter === 0 ? 0 : Math.max(-2, Math.min(2, x.alter + cmd.alter)) });
      if (sel) {
        const pitches = sel.pitches.map(shift);
        return { project: setPitches(project, ed.pos, pitches), ed: { ...ed, pitch: pitches[pitches.length - 1] } };
      }
      const lastNote = ed.last ? getEvent(project, ed.last)?.e : null;
      if (ed.last && lastNote?.kind === 'note') {
        const pitches = lastNote.pitches.map(shift);
        return { project: setPitches(project, ed.last, pitches), ed: { ...ed, pitch: pitches[pitches.length - 1] } };
      }
      return { project, ed: { ...ed, pitch: shift(ed.pitch) } };
    }
    case 'delete': {
      if (ed.selected && atEvent(project, ed.pos)) return { project: toRest(project, ed.pos), ed: { ...ed, selected: false } };
      const prev = moveLeft(project, ed.pos);
      if (prev.bar === ed.pos.bar && prev.tick === ed.pos.tick) return { project, ed };
      return { project: toRest(project, prev), ed: { ...ed, pos: prev, selected: false } };
    }
    case 'tie': {
      if (sel) return { project: toggleTie(project, ed.pos), ed };
      const prev = moveLeft(project, ed.pos);
      return { project: toggleTie(project, prev), ed };
    }
    case 'escape':
      return { project, ed: ed.selected ? { ...ed, selected: false } : { ...ed, active: false } };
    case 'addMeasure':
      return { project: insertMeasure(project, ed.pos.bar), ed: { ...ed, pos: { bar: ed.pos.bar + 1, tick: 0 }, selected: false } };
    case 'barline':
      return { project: setBarline(project, ed.pos.bar, cmd.kind), ed };
    case 'rebar': {
      const p = rebarAll(project);
      return { project: p, ed: { ...ed, pos: clampPos(p, ed.pos), selected: false } };
    }
    case 'text':
      return { project: setText(project, ed.pos, cmd.field, cmd.value), ed };
    case 'tuplet':
      return { project, ed: { ...ed, tuplet: !ed.tuplet, dur: { ...ed.dur, dots: 0 } } };
    case 'artic': {
      const t = markTarget(project, ed);
      return t ? { project: toggleArtic(project, t, cmd.value), ed } : { project, ed };
    }
    case 'dynamic': {
      const t = markTarget(project, ed);
      return t ? { project: setDynamic(project, t, cmd.value), ed } : { project, ed };
    }
    case 'mark':
      return { project: setMeasureMark(project, ed.pos.bar, cmd.field, cmd.value as never), ed };
    case 'koma': {
      const t = sel ? ed.pos : ed.last && getEvent(project, ed.last)?.e.kind === 'note' ? ed.last : null;
      if (t) {
        const p2 = setKoma(project, t, cmd.aeu);
        const e = getEvent(p2, t)?.e;
        return { project: p2, ed: { ...ed, pitch: e?.kind === 'note' ? e.pitches[e.pitches.length - 1] : ed.pitch } };
      }
      // İmlecin perdesine uygula: sonraki yazılan nota komalı olur.
      const pitch: Pitch = { step: ed.pitch.step, octave: ed.pitch.octave, alter: 0 };
      if (ed.pitch.aeu !== cmd.aeu) pitch.aeu = cmd.aeu;
      return { project, ed: { ...ed, pitch } };
    }
    case 'slur':
    case 'hairpin':
    case 'ornament':
    case 'trem':
    case 'gliss':
    case 'grace':
    case 'finger':
    case 'eventText': {
      const t = markTarget(project, ed);
      if (!t) return { project, ed };
      const f = staffKeyAt(project, t.staff ?? 0, t.bar).fifths;
      const p =
        cmd.type === 'slur'
          ? toggleSlur(project, t)
          : cmd.type === 'hairpin'
            ? setHairpin(project, t, cmd.value)
            : cmd.type === 'ornament'
              ? setOrnament(project, t, cmd.value)
              : cmd.type === 'trem'
                ? toggleTrem(project, t)
                : cmd.type === 'gliss'
                  ? toggleGliss(project, t)
                  : cmd.type === 'grace'
                    ? toggleGrace(project, t, cmd.dir, cmd.slash, f)
                    : cmd.type === 'finger'
                      ? setFinger(project, t, cmd.value)
                      : setEventText(project, t, cmd.value);
      return { project: p, ed };
    }
    case 'verse':
      return { project: setVerse(project, ed.pos, cmd.verse, cmd.value), ed };
    case 'measureText': {
      const bar = ed.pos.bar;
      const cur = project.measures[bar]?.[cmd.field];
      // Prova işaretinde değer verilmezse sıradaki harf; varsa kaldırılır.
      const value = cmd.value ?? (cmd.field === 'rehearsal' && !cur ? nextRehearsal(project, bar) : undefined);
      return { project: setMeasureText(project, bar, cmd.field, value), ed };
    }
    case 'meterChange': {
      const p = setMeterChange(project, ed.pos.bar, cmd.meter);
      return { project: p, ed: { ...ed, pos: clampPos(p, { ...ed.pos, tick: 0 }), selected: false } };
    }
    case 'keyChange': {
      // Yazılı perde görünümünde seçilen ton portenin yazılı tonudur: konser tonuna çevrilir.
      const s = project.staves[ed.pos.staff ?? 0]?.shift;
      return { project: setKeyChange(project, ed.pos.bar, cmd.key && s ? transposeKey(cmd.key, -s) : cmd.key), ed };
    }
    case 'tempoChange':
      return { project: setTempoChange(project, ed.pos.bar, cmd.tempo), ed };
    case 'select':
      if (ed.range) return { project, ed: { ...ed, range: null } };
      return { project, ed: { ...ed, range: { from: ed.pos.bar, to: ed.pos.bar }, selected: false } };
    case 'selectTo':
      return { project, ed: { ...ed, range: { from: ed.range?.from ?? ed.pos.bar, to: cmd.bar }, pos: { ...ed.pos, bar: cmd.bar, tick: 0 } } };
    case 'paste': {
      const clip = getClipboard();
      if (!clip) return { project, ed, message: 'Pano boş: önce ölçü seçip kopyalayın' };
      const p = pasteMeasures(project, ed.pos.bar, clip);
      const n = clip.meters.length;
      return { project: p, ed: { ...ed, range: { from: ed.pos.bar, to: ed.pos.bar + n - 1 }, selected: false }, message: `${n} ölçü yapıştırıldı` };
    }
    case 'copy':
    case 'cut':
    case 'clearRange':
    case 'deleteRange':
    case 'duplicate':
      return { project, ed, message: 'Önce ölçü seçin (Seç)' };
    case 'staff': {
      if (cmd.staff >= project.staves.length) return { project, ed };
      const pos = clampPos(project, { ...ed.pos, staff: cmd.staff });
      const clef = project.staves[cmd.staff].clef;
      return { project, ed: { ...ed, pos, selected: false, pitch: fromDiatonic(bottomLine(clef) + 4, staffKeyAt(project, cmd.staff, pos.bar).fifths) } };
    }
  }
}

/** Fiziksel klavye tuşunu komuta çevirir (eşleşme yoksa null). */
export function keyToCommand(e: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'altKey'>): Command | null {
  if (e.metaKey || e.ctrlKey || e.altKey) return null;
  const k = e.key;
  if (k === 'ArrowUp') return { type: 'up', octave: e.shiftKey };
  if (k === 'ArrowDown') return { type: 'down', octave: e.shiftKey };
  if (k === 'ArrowLeft') return { type: 'left' };
  if (k === 'ArrowRight') return { type: 'right' };
  if (k === 'Enter') return { type: 'write' };
  if (k in DIGIT_DURATION) return { type: 'duration', base: DIGIT_DURATION[k] };
  if (k === '.') return { type: 'dot' };
  if (k === '0') return { type: 'rest' };
  if (k === '+') return { type: 'accidental', alter: 1 };
  if (k === '-') return { type: 'accidental', alter: -1 };
  if (k === '=') return { type: 'accidental', alter: 0 };
  if (k === 'Backspace' || k === 'Delete') return { type: 'delete' };
  if (k === 'Escape') return { type: 'escape' };
  if (k === 't' || k === 'T') return { type: 'tuplet' };
  if (/^[a-gA-G]$/.test(k)) return { type: 'letter', step: k.toUpperCase() as Step };
  return null;
}

export const durLabel = (d: Duration) => `${d.base}${d.dots ? '.' : ''}`;
