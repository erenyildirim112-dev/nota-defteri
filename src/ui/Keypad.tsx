import { useState } from 'react';
import { meterAt, sameKey, sameMeter, tempoAt } from '../model/changes';
import { staffKeyAt } from '../model/yazili';
import { METER_OPTIONS, meterId } from '../model/meter';
import { AEU_ACCIDENTALS, KEY_OPTIONS, SOLFEGE } from '../model/pitch';
import { JUMP_TEXT } from '../render/mei';
import type { Artic, Barline, DurBase, Duration, Dynamic, Jump, Project, Step } from '../model/types';
import type { Command, EditorState } from './editor';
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

/** Yaylı ve teknik işaretler. */
const TECH: { value: Artic; label: string; name: string }[] = [
  { value: 'down', label: '⊓', name: 'Aşağı yay' },
  { value: 'up', label: '∨', name: 'Yukarı yay' },
  { value: 'harm', label: '○', name: 'Flajole (armonik)' },
];

/** Sık kullanılan icra yazıları. */
const TEXTS = ['pizz.', 'arco', 'dolce', 'espressivo', 'legato', 'cantabile', 'rit.', 'accel.', 'a tempo', 'rubato', 'sul tasto', 'sul pont.', 'con sord.', 'senza sord.', 'solo', 'tutti', 'div.', 'unis.'];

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
  /** Ölçü paneli için (yoksa sekme gizlenir). */
  project?: Project;
  ed?: EditorState;
}

/** Telefon için ekran klavyesi. Dokunma hedefleri en az 44 px. */
type Panel = 'lines' | 'marks' | 'orn' | 'measure';

export function Keypad({ dur, onCommand, onUndo, canUndo, tuplet, aeu, staves, staff = 0, project, ed }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const lines = panel === 'lines';
  const marks = panel === 'marks';
  const orn = panel === 'orn';
  const measure = panel === 'measure';
  const range = ed?.range ?? null;
  const toggle = (x: Panel) => setPanel((cur) => (cur === x ? null : x));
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
        {B('Süsleme', 'Süsleme, bağ, çatal, yay ve yazı', () => toggle('orn'), { cls: orn ? 'tab on' : 'tab', pressed: orn })}
        {project && ed && B(range ? 'Seçim' : 'Ölçü', 'Ölçü: seçim, kopyala/yapıştır, prova işareti, usul/ton/tempo değişimi', () => toggle('measure'), { cls: measure || range ? 'tab on' : 'tab', pressed: measure })}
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
      {orn && (
        <div className="palette" role="group" aria-label="Süsleme ve bağlar">
          <div className="row marks" role="group" aria-label="Bağ ve çatal">
            {B(<span className="glyph">⁀</span>, 'Legato bağı (başlat / bitir)', { type: 'slur' })}
            {B(<span className="glyph">𝆒</span>, 'Crescendo çatalı (buradan)', { type: 'hairpin', value: 'cresc' })}
            {B(<span className="glyph">𝆓</span>, 'Diminuendo çatalı (buradan)', { type: 'hairpin', value: 'dim' })}
            {B('Çatal sonu', 'Çatal burada biter', { type: 'hairpin', value: 'stop' }, { cls: 'small' })}
          </div>
          <div className="row marks" role="group" aria-label="Süsleme">
            {B(<i className="tr">tr</i>, 'Tril', { type: 'ornament', value: 'tr' })}
            {B(<span className="glyph">𝆖</span>, 'Mordan', { type: 'ornament', value: 'mord' })}
            {B(<span className="glyph">𝆗</span>, 'Grupetto', { type: 'ornament', value: 'turn' })}
            {B(<span className="glyph">⫽</span>, 'Tremolo', { type: 'trem' })}
            {B(<span className="glyph">⟋</span>, 'Glissando (sonraki notaya)', { type: 'gliss' })}
          </div>
          <div className="row marks" role="group" aria-label="Süsleme notası ve teknik">
            {B('Çarpma', 'Çarpma (acciaccatura): üstten süsleme notası', { type: 'grace', dir: 1, slash: true }, { cls: 'small' })}
            {B('Çarpma ↓', 'Çarpma: alttan süsleme notası', { type: 'grace', dir: -1, slash: true }, { cls: 'small' })}
            {B('Apoj.', 'Appoggiatura: üstten uzun süsleme notası', { type: 'grace', dir: 1, slash: false }, { cls: 'small' })}
            {TECH.map((a) => B(<span className="glyph">{a.label}</span>, a.name, { type: 'artic', value: a.value }))}
          </div>
          <div className="row marks" role="group" aria-label="Parmak ve yazı">
            <select
              aria-label="Parmak numarası"
              value=""
              onChange={(e) => {
                onCommand({ type: 'finger', value: e.target.value });
              }}
            >
              <option value="">Parmak…</option>
              {['0', '1', '2', '3', '4', '5'].map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              aria-label="İcra yazısı (pizz., dolce…)"
              value=""
              onChange={(e) => {
                if (e.target.value) onCommand({ type: 'eventText', value: e.target.value });
              }}
            >
              <option value="">Yazı: pizz., dolce…</option>
              {TEXTS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {measure && project && ed && <MeasurePanel key={ed.pos.bar} project={project} ed={ed} onCommand={onCommand} B={B} />}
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

type BFn = (
  label: React.ReactNode,
  aria: string,
  cmd: Command | (() => void),
  extra?: { cls?: string; pressed?: boolean; disabled?: boolean; hint?: string },
) => React.ReactNode;

/** Ölçü paneli: seçim ve pano, prova işareti, icracı notu, usul/ton/tempo değişimi. */
function MeasurePanel({ project, ed, onCommand, B }: { project: Project; ed: EditorState; onCommand: (c: Command) => void; B: BFn }) {
  const bar = ed.pos.bar;
  const meta = project.measures[bar];
  const range = ed.range;
  const m = meterAt(project, bar);
  // Yazılı perde görünümünde portenin yazılı tonu gösterilir (seçim konser tonuna çevrilerek saklanır).
  const staff = ed.pos.staff ?? 0;
  const k = staffKeyAt(project, staff, bar);
  const t = tempoAt(project, bar);
  const prevM = bar > 0 ? meterAt(project, bar - 1) : null;
  const prevK = bar > 0 ? staffKeyAt(project, staff, bar - 1) : null;
  const n = range ? Math.abs(range.to - range.from) + 1 : 0;
  const [note, setNote] = useState(meta?.note ?? '');
  return (
    <div className="palette" role="group" aria-label="Ölçü">
      <p className="kp-info" aria-live="polite">
        {range ? `${Math.min(range.from, range.to) + 1}–${Math.max(range.from, range.to) + 1}. ölçüler seçili (${n} ölçü) · ◀ ▶ seçimi uzatır, ▲ ▼ transpoze eder` : `${bar + 1}. ölçü`}
      </p>
      <div className="row marks" role="group" aria-label="Seçim ve pano">
        {B(range ? 'Seçimi kapat' : 'Seç', range ? 'Ölçü seçimini kapat' : 'Bu ölçüyü seç (sonra ◀ ▶ ya da başka ölçüye dokunarak genişletin)', { type: 'select' }, { cls: range ? 'small on' : 'small', pressed: !!range })}
        {B('Kopyala', 'Seçili ölçüleri kopyala (⌘C)', { type: 'copy' }, { cls: 'small', disabled: !range })}
        {B('Kes', 'Seçili ölçüleri kes (⌘X)', { type: 'cut' }, { cls: 'small', disabled: !range })}
        {B('Yapıştır', 'Panodakini bu ölçüden başlayarak yapıştır (⌘V)', { type: 'paste' }, { cls: 'small' })}
      </div>
      <div className="row marks" role="group" aria-label="Seçim işlemleri">
        {B('Boşalt', 'Seçili ölçüleri boşalt (eslerle doldur)', { type: 'clearRange' }, { cls: 'small', disabled: !range })}
        {B('Ölçüleri sil', 'Seçili ölçüleri tamamen sil', { type: 'deleteRange' }, { cls: 'small', disabled: !range })}
        {B('Çoğalt', 'Seçili ölçüleri arkasına bir kez daha ekle (⌘D)', { type: 'duplicate' }, { cls: 'small', disabled: !range })}
      </div>
      <div className="row marks" role="group" aria-label="Ölçü işaretleri">
        {B(meta?.rehearsal ? `Prova ${meta.rehearsal} ✕` : 'Prova harfi', meta?.rehearsal ? 'Prova işaretini kaldır' : 'Prova işareti ekle (A, B, C…)', { type: 'measureText', field: 'rehearsal' }, { cls: 'small', pressed: !!meta?.rehearsal })}
        <input
          className="kp-input"
          aria-label="İcracı notu (ölçünün üstünde kırmızı yazı: nefes al, şefe bak…)"
          placeholder="İcracı notu…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => note !== (meta?.note ?? '') && onCommand({ type: 'measureText', field: 'note', value: note })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </div>
      {bar > 0 && (
        <div className="row marks changes" role="group" aria-label="Bu ölçüde değişim">
          <label>
            Usul
            <select
              aria-label={`${bar + 1}. ölçüden itibaren usul`}
              value={meterId(m)}
              onChange={(e) => {
                const o = METER_OPTIONS.find((x) => x.id === e.target.value);
                if (o) onCommand({ type: 'meterChange', meter: prevM && sameMeter(prevM, o.meter) ? undefined : o.meter });
              }}
            >
              {!METER_OPTIONS.some((o) => o.id === meterId(m)) && <option value={meterId(m)}>{meterId(m)}</option>}
              {METER_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ton
            <select
              aria-label={`${bar + 1}. ölçüden itibaren ton`}
              value={`${k.fifths}:${k.mode}`}
              onChange={(e) => {
                const [f, md] = e.target.value.split(':');
                const key = { fifths: Number(f), mode: md as 'major' | 'minor' };
                onCommand({ type: 'keyChange', key: prevK && sameKey(prevK, key) ? undefined : key });
              }}
            >
              {KEY_OPTIONS.map((o) => (
                <option key={`${o.key.fifths}:${o.key.mode}`} value={`${o.key.fifths}:${o.key.mode}`}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            ♩=
            <input
              key={`t-${bar}-${t}`}
              type="number"
              inputMode="numeric"
              min={20}
              max={300}
              aria-label={`${bar + 1}. ölçüden itibaren tempo`}
              defaultValue={t}
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (v >= 20 && v <= 300 && v !== t) onCommand({ type: 'tempoChange', tempo: v });
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
          </label>
          {(meta?.meter || meta?.key || meta?.tempo) &&
            B('Değişimi kaldır', 'Bu ölçüdeki usul, ton ve tempo değişimlerini kaldır', () => {
              if (meta?.meter) onCommand({ type: 'meterChange' });
              if (meta?.key) onCommand({ type: 'keyChange' });
              if (meta?.tempo) onCommand({ type: 'tempoChange' });
            }, { cls: 'small' })}
        </div>
      )}
    </div>
  );
}
