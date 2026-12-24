import { useState } from 'react';
import { AEU_ACCIDENTALS, SOLFEGE } from '../model/pitch';
import { JUMP_TEXT } from '../render/mei';
import type { Artic, Barline, DurBase, Duration, Dynamic, Jump, Step } from '../model/types';
import type { Command } from './editor';
import { DotGlyph, DurGlyph, IconArrow, IconBackspace, IconUndo, RestGlyph, TieGlyph, TupletGlyph } from './icons';

const DURS: { base: DurBase; key: string; name: string }[] = [
  { base: 1, key: '3', name: 'Birlik' },
  { base: 2, key: '2', name: 'İkilik' },
  { base: 4, key: '1', name: 'Dörtlük' },
  { base: 8, key: '4', name: 'Sekizlik' },
  { base: 16, key: '5', name: 'On altılık' },
  { base: 32, key: '6', name: 'Otuz ikilik' },
];

const STEPS: Step[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const BARLINES: { kind: Barline; label: string }[] = [
  { kind: 'single', label: 'Ölçü çizgisi' },
  { kind: 'double', label: 'Çift çizgi' },
  { kind: 'repeat-start', label: 'Tekrar başı' },
  { kind: 'repeat-end', label: 'Tekrar sonu' },
  { kind: 'end', label: 'Bitiş çizgisi' },
];

const ARTICS: { value: Artic; label: string; name: string }[] = [
  { value: 'stacc', label: '·', name: 'Staccato' },
  { value: 'ten', label: '–', name: 'Tenuto' },
  { value: 'acc', label: '>', name: 'Aksan' },
  { value: 'marc', label: '^', name: 'Marcato' },
  { value: 'ferm', label: '𝄐', name: 'Fermata (durak)' },
];

const DYNAMICS: { value: Dynamic; label: string }[] = [
  { value: 'pp', label: 'pp' },
  { value: 'p', label: 'p' },
  { value: 'mp', label: 'mp' },
  { value: 'mf', label: 'mf' },
  { value: 'f', label: 'f' },
  { value: 'ff', label: 'ff' },
  { value: 'sfz', label: 'sfz' },
  { value: 'fp', label: 'fp' },
  { value: 'cresc', label: 'cresc.' },
  { value: 'dim', label: 'dim.' },
];

const JUMPS: Jump[] = ['fine', 'dc', 'dc-fine', 'dc-coda', 'ds', 'ds-fine', 'ds-coda', 'to-coda'];

interface Props {
  dur: Duration;
  onCommand: (c: Command) => void;
  onUndo: () => void;
  canUndo: boolean;
  /** Triole kipi açık mı. */
  tuplet?: boolean;
  /** Türk müziği koma işaretleri satırı. */
  aeu?: boolean;
  /** Porte seçimi (piyano: ["Sağ el", "Sol el"]). */
  staves?: string[];
  staff?: number;
}

/** Telefon için ekran klavyesi. Dokunma hedefleri en az 44 px. */
export function Keypad({ dur, onCommand, onUndo, canUndo, tuplet, aeu, staves, staff = 0 }: Props) {
  const [panel, setPanel] = useState<'lines' | 'marks' | null>(null);
  const lines = panel === 'lines';
  const marks = panel === 'marks';
  const toggle = (x: 'lines' | 'marks') => setPanel((cur) => (cur === x ? null : x));
  const B = (
    label: React.ReactNode,
    aria: string,
    cmd: Command | (() => void),
    extra: { cls?: string; pressed?: boolean; disabled?: boolean; hint?: string } = {},
  ) => (
    <button
      type="button"
      key={aria}
      className={extra.cls}
      aria-label={aria}
      title={aria}
      aria-pressed={extra.pressed}
      disabled={extra.disabled}
      // Odağı porteden almasın; çift dokunma yakınlaştırmasın.
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => (typeof cmd === 'function' ? cmd() : onCommand(cmd))}
    >
      {label}
      {extra.hint && <kbd className="kh">{extra.hint}</kbd>}
    </button>
  );

  return (
    <div className="keypad" role="toolbar" aria-label="Nota klavyesi">
      <div className="kp-tabs" role="group" aria-label="Paletler">
        <span className="kp-title">Nota girişi</span>
        {B('Çizgiler', 'Çizgiler', () => toggle('lines'), { cls: lines ? 'tab on' : 'tab', pressed: lines })}
        {B('İşaretler', 'İşaretler: artikülasyon, dinamik, volta, D.C./D.S.', () => toggle('marks'), { cls: marks ? 'tab on' : 'tab', pressed: marks })}
      </div>
      {lines && (
        <div className="palette" role="group" aria-label="Çizgiler">
          <div className="row lines">
            {BARLINES.map((b) =>
              B(
                b.label,
                b.label,
                () => {
                  onCommand({ type: 'barline', kind: b.kind });
                  setPanel(null);
                },
                { cls: 'small' },
              ),
            )}
          </div>
        </div>
      )}
      {marks && (
        <div className="palette" role="group" aria-label="İşaretler">
          <div className="row marks" role="group" aria-label="Artikülasyon">
            {ARTICS.map((a) => B(<span className="glyph">{a.label}</span>, a.name, { type: 'artic', value: a.value }))}
          </div>
          <div className="row marks dyn" role="group" aria-label="Dinamik">
            {DYNAMICS.map((d) => B(<i>{d.label}</i>, `Dinamik ${d.label}`, { type: 'dynamic', value: d.value }, { cls: 'small' }))}
          </div>
          <div className="row marks" role="group" aria-label="Ölçü işaretleri">
            {B('1.', '1. son (volta)', { type: 'mark', field: 'ending', value: 1 }, { cls: 'small' })}
            {B('2.', '2. son (volta)', { type: 'mark', field: 'ending', value: 2 }, { cls: 'small' })}
            {B(<span className="glyph">𝄋</span>, 'Segno', { type: 'mark', field: 'sign', value: 'segno' })}
            {B(<span className="glyph">𝄌</span>, 'Coda', { type: 'mark', field: 'sign', value: 'coda' })}
            <select
              aria-label="Yönlendirme (ölçü sonuna)"
              value=""
              onChange={(e) => {
                if (e.target.value) onCommand({ type: 'mark', field: 'jump', value: e.target.value as Jump });
              }}
            >
              <option value="">D.C. / D.S. / Fine…</option>
              {JUMPS.map((j) => (
                <option key={j} value={j}>
                  {JUMP_TEXT[j]}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {staves && staves.length > 1 && (
        <div className="row staves" role="group" aria-label="Porte">
          {staves.map((name, i) => B(name, `${name} portesine yaz`, { type: 'staff', staff: i }, { cls: staff === i ? 'small on' : 'small', pressed: staff === i }))}
        </div>
      )}
      {aeu && (
        <div className="row koma" role="group" aria-label="Koma işaretleri (AEU)">
          {AEU_ACCIDENTALS.map((a) => B(a.short, a.name, { type: 'koma', aeu: a.aeu }, { cls: 'small' }))}
        </div>
      )}
      <div className="row durs" role="group" aria-label="Süre">
        {DURS.map((d) =>
          B(<DurGlyph base={d.base} />, `${d.name} (${d.key})`, { type: 'duration', base: d.base }, { pressed: dur.base === d.base, cls: dur.base === d.base ? 'dur on' : 'dur', hint: d.key }),
        )}
        {B(<DotGlyph />, 'Noktalı (.)', { type: 'dot' }, { pressed: dur.dots > 0, cls: dur.dots > 0 ? 'dur on' : 'dur', hint: '.' })}
        {B(<RestGlyph />, 'Es (0)', { type: 'rest' }, { cls: 'dur', hint: '0' })}
        {B(<TupletGlyph />, 'Triole (T)', { type: 'tuplet' }, { pressed: !!tuplet, cls: tuplet ? 'dur on' : 'dur', hint: 'T' })}
      </div>
      <div className="row notes" role="group" aria-label="Notalar">
        {STEPS.map((s) =>
          B(
            <>
              <span className="solf">{SOLFEGE[s]}</span>
              <small>{s}</small>
            </>,
            `${SOLFEGE[s]} yaz (${s})`,
            { type: 'letter', step: s },
            { cls: 'note-key' },
          ),
        )}
        {B(<>Yaz</>, 'İmlecin perdesine yaz (Enter)', { type: 'write' }, { cls: 'primary wide', hint: '⏎' })}
      </div>
      <div className="row">
        {B(<span className="acc">♯</span>, 'Diyez (+)', { type: 'accidental', alter: 1 })}
        {B(<span className="acc">♭</span>, 'Bemol (−)', { type: 'accidental', alter: -1 })}
        {B(<span className="acc">♮</span>, 'Natürel (=)', { type: 'accidental', alter: 0 })}
        {B(
          <>
            8<sup>va</sup>
            <IconArrow dir="up" size={14} />
          </>,
          'Oktav yukarı (⇧▲)',
          { type: 'up', octave: true },
          { cls: 'small oct' },
        )}
        {B(
          <>
            8<sup>va</sup>
            <IconArrow dir="down" size={14} />
          </>,
          'Oktav aşağı (⇧▼)',
          { type: 'down', octave: true },
          { cls: 'small oct' },
        )}
        {B(<TieGlyph />, 'Bağ', { type: 'tie' })}
        {B(<IconBackspace />, 'Sil (⌫)', { type: 'delete' })}
        {B(<IconUndo />, 'Geri al (⌘Z)', onUndo, { disabled: !canUndo })}
      </div>
      <div className="row nav">
        {B(<IconArrow dir="left" />, 'İmleç sola (◀)', { type: 'left' }, { cls: 'arrow' })}
        {B(<IconArrow dir="up" />, 'Perde yukarı (▲)', { type: 'up' }, { cls: 'arrow' })}
        {B(<IconArrow dir="down" />, 'Perde aşağı (▼)', { type: 'down' }, { cls: 'arrow' })}
        {B(<IconArrow dir="right" />, 'İmleç sağa (▶)', { type: 'right' }, { cls: 'arrow' })}
        {B('+ Ölçü', 'Ölçü ekle', { type: 'addMeasure' }, { cls: 'small' })}
        {B('Ölçüle', 'Ölçüle: eseri usule göre yeniden böl', { type: 'rebar' }, { cls: 'small' })}
      </div>
    </div>
  );
}
