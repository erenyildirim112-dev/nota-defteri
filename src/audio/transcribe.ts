import { measureTicks, splitSpan } from '../model/duration';
import { createProject, note, rest } from '../model/factory';
import { newId } from '../model/id';
import { rebar } from '../model/rebar';
import type { Clef, KeySig, Meter, MusicEvent, Project } from '../model/types';
import { detectKey, spellMakam, spellMidi } from './key';
import { framesToNotes, type RawNote } from './notes';
import { ANALYSIS_RATE } from './pitch';
import { trackMelody } from './melody';
import { chooseTempo, gridUnit, phaseOf, trackGrid, type GridNote } from './rhythm';
import { buildEnsemble, cleanPoly, polyphony } from './ensemble';
import type { PolyNote } from './poly';
import { applyRoadmap, type RoadmapInfo } from './roadmap';
import { stemParts, type StemSource } from './stems';

export type OctaveMode = 'auto' | 'heard' | 'up' | 'down';

/**
 * Kayıttaki müzik: tek ezgi (şarkı, tek çalgı) ya da bütün partiler (yaylı grubu: Keman/Viyola/Viyolonsel
 * adları ve anahtarlarıyla; topluluk: koro, oda müziği…). Otomatik: çok seslilikten karar verilir.
 */
export type SourceKind = 'auto' | 'melody' | 'strings' | 'ensemble';

export const KIND_LABEL: Record<SourceKind, string> = {
  auto: 'Otomatik',
  melody: 'Tek ezgi (şarkı, tek çalgı)',
  strings: 'Yaylı grubu (tüm partiler)',
  ensemble: 'Başka topluluk (tüm partiler)',
};

export interface AudioSettings {
  /** null = otomatik */
  bpm: number | null;
  meter: Meter;
  /** En kısa nota: 32 (otuz ikilik), 16 (on altılık) ya da 8 (sekizlik). */
  minNote: 32 | 16 | 8;
  octave: OctaveMode;
  /** Kullanıcının "Tempo ½ / ×2" seçimi (otomatik tempoya çarpan). */
  tempoFactor: number;
  /**
   * Kullanıcının "◀ Ölçü başı ▶" kaydırması (on altılık; en kısa nota 8'likse sekizlik). 0: ilk nota ölçü
   * başında (kayıt ilk notayla başlar).
   */
  downbeatShift: number;
  /** null = otomatik */
  key: KeySig | null;
  /** Eski kayıtlarda yok: 'auto' sayılır. */
  kind?: SourceKind;
  /** Parti sayısı; null/yok = otomatik */
  parts?: number | null;
  /** Trafik: tekrarlar röpriz, dolap, D.C./D.S. ile yazılır. Yok = açık (eski kayıtlar da trafikli yazılır). */
  trafik?: boolean;
  /** Makam: eşit düzenden komaca sapan perdeler AEU koma işaretleriyle yazılır. */
  makam?: boolean;
  /** Sunucuda ayrılmış şarkıda eşlik partileri (gitar, klavye…) de yazılır. Yok = evet. */
  eslik?: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  bpm: null,
  meter: { count: 4, unit: 4, groups: [1, 1, 1, 1] },
  minNote: 32,
  octave: 'auto',
  tempoFactor: 1,
  downbeatShift: 0,
  key: null,
  kind: 'auto',
  parts: null,
  trafik: true,
};

/** Projede saklanan kaynak: yeniden ayar, kaydı tekrar çözümlemeden yapılır. */
export interface AudioSource {
  name: string;
  duration: number;
  notes: RawNote[];
  /** Çok sesli çözümleme (bütün sesler); eski kayıtlarda yok. */
  poly?: PolyNote[];
  /** Sunucuda (sesnota) parçalara ayrılmış şarkı: varsa partiler buradan yazılır. */
  stems?: StemSource;
  settings: AudioSettings;
}

export interface TranscribeInfo {
  bpm: number;
  autoBpm: number;
  key: KeySig;
  downbeat: number;
  shift: number;
  clef: Clef;
  noteCount: number;
  /** Yazılan: tek ezgi ya da partisyon */
  mode: 'melody' | 'ensemble';
  /** Partisyonda parti adları */
  parts: string[];
  /** Trafik uygulandıysa: işaretler ve ölçü sayıları */
  roadmap: RoadmapInfo | null;
}

/** Çok sesliliği bu ortalamayı aşan kayıt "topluluk" sayılır (tek ezgi ≈ 1, ikili ≈ 2). */
export const POLY_THRESHOLD = 1.6;

/** Kaydın nasıl yazılacağı (otomatik seçim çözülmüş). */
export function resolveKind(src: AudioSource): Exclude<SourceKind, 'auto'> {
  if (src.stems) return 'ensemble';
  const k = src.settings.kind ?? 'auto';
  if (!src.poly?.length || k === 'melody') return 'melody';
  if (k !== 'auto') return k;
  return polyphony(cleanPoly(src.poly)) >= POLY_THRESHOLD || !src.notes.length ? 'ensemble' : 'melody';
}

/** Ses örneklerinden (16 kHz mono) ham notalar. */
export function analyze(samples: Float32Array, sr = ANALYSIS_RATE, onProgress?: (p: number) => void): RawNote[] {
  return framesToNotes(trackMelody(samples, sr, { onProgress }));
}

/** Ham notalardan nota yazımı (saf işlev: aynı girdi → aynı eser). */
export function buildScore(raw: RawNote[], s: AudioSettings): { grid: GridNote[]; unit: number; info: TranscribeInfo; events: MusicEvent[]; meter: Meter } {
  const unit = gridUnit(s.minNote);
  const M = Math.round(measureTicks(s.meter) / unit);
  // Ölçü ilk notayla başlar; kaydırma yalnız ölçü çizgilerini (on altılık adımlarla) kaydırır.
  // Otomatik tempo ilk nota ölçü başındayken seçilir: kaydırma tempoyu değiştirmez.
  const phase = phaseOf(s.downbeatShift, unit, M);
  const auto = chooseTempo(raw, unit, s.meter, 0);
  const autoBpm = auto.bpm;
  const bpm = Math.round((s.bpm ?? autoBpm) * s.tempoFactor * 2) / 2;
  const tracked = bpm === autoBpm && phase === 0 ? auto.tracked : trackGrid(raw, bpm, unit, s.meter, undefined, phase);
  const grid = tracked.grid;
  const key = s.key ?? detectKey(grid);
  // Yazım oktavı
  const mids = raw.map((n) => n.midi).sort((a, b) => a - b);
  const med = mids.length ? mids[mids.length >> 1] : 67;
  let shift = 0;
  let clef: Clef = 'G';
  if (s.octave === 'up') shift = 12;
  else if (s.octave === 'down') shift = -12;
  else if (s.octave === 'auto') shift = med < 61 ? 12 : 0; // erkek sesi: Sol anahtarında bir oktav yukarı yazılır (alışılmış)
  else if (med < 57) clef = 'F';
  if (s.octave !== 'heard' && med + shift < 52) clef = 'F';

  const downbeat = tracked.downbeat;

  // Tek uzun dizi: baştaki boşluk (öncül) + notalar/esler; son nota ölçü sonuna uzatılır.
  const events: MusicEvent[] = [];
  const pushSpan = (start: number, len: number, midi: number | null) => {
    const ticks = splitSpan(start * unit, len * unit);
    ticks.forEach((d, i) => {
      if (midi === null) events.push(rest(d));
      else events.push(note(s.makam ? spellMakam(midi + shift, key) : spellMidi(Math.round(midi + shift), key), d, i < ticks.length - 1 ? { tieNext: true } : {}));
    });
  };
  let pos = 0;
  if (downbeat) {
    pushSpan(0, downbeat, null);
    pos = downbeat;
  }
  grid.forEach((g, k) => {
    const at = g.at - (grid[0]?.at ?? 0) + downbeat;
    if (at > pos) pushSpan(pos, at - pos, null);
    let len = g.len;
    if (k === grid.length - 1) {
      const end = at + len;
      len += (M - (end % M)) % M;
    }
    pushSpan(at, len, g.midi);
    pos = at + len;
  });
  return { grid, unit, info: { bpm, autoBpm, key, downbeat, shift, clef, noteCount: grid.length, mode: 'melody', parts: [], roadmap: null }, events, meter: s.meter };
}

/** Sesten nota eserini oluşturur ya da (aynı id ile) yeniden ayarlar. */
export function transcribe(source: AudioSource, base?: Project): { project: Project; info: TranscribeInfo } {
  const kind = resolveKind(source);
  if (kind !== 'melody') return transcribeEnsemble(source, kind, base);
  const { events, info, meter } = buildScore(source.notes, source.settings);
  const blank = createProject({ title: source.name, meter, clef: info.clef, measures: 1, folderId: 'sesten-nota' });
  const p0: Project = {
    ...blank,
    ...(base ? { id: base.id, title: base.title, composer: base.composer, folderId: base.folderId, createdAt: base.createdAt, instrument: base.instrument } : {}),
    key: info.key,
    tempo: Math.round(info.bpm),
    audio: source,
    ...(source.settings.makam ? { system: 'aeu' as const } : base?.system ? { system: base.system } : {}),
  };
  p0.staves[0].voices[0].bars = [{ events: events.length ? events : [rest({ base: 1, dots: 0 })] }];
  const { project, info: roadmap } = withRoadmap(rebar(p0, meter), source.settings);
  return { project: { ...project, updatedAt: Date.now() }, info: { ...info, roadmap } };
}

/** Ayar açıksa (varsayılan) trafiği uygular. */
function withRoadmap(p: Project, s: AudioSettings): { project: Project; info: RoadmapInfo | null } {
  return s.trafik === false ? { project: p, info: null } : applyRoadmap(p);
}

/** Bütün partiler: her parti ayrı porte (adı ve anahtarıyla), hepsi aynı ritim ızgarasında. */
function transcribeEnsemble(source: AudioSource, kind: 'strings' | 'ensemble', base?: Project): { project: Project; info: TranscribeInfo } {
  const s = source.settings;
  const st = source.stems ? stemParts(source.stems, s.eslik !== false) : null;
  const r = buildEnsemble(st ? st.poly : (source.poly ?? []), {
    bpm: s.bpm,
    tempoFactor: s.tempoFactor,
    downbeatShift: s.downbeatShift,
    meter: s.meter,
    minNote: s.minNote,
    key: s.key,
    parts: s.parts ?? null,
    kind,
    ...(st && source.stems ? { fixed: st.fixed, chords: source.stems.chords, tempoHint: source.stems.tempo } : {}),
  });
  const blank = createProject({ title: source.name, meter: s.meter, clef: r.parts[0]?.clef ?? 'G', measures: 1, folderId: 'sesten-nota' });
  const p0: Project = {
    ...blank,
    ...(base ? { id: base.id, title: base.title, composer: base.composer, folderId: base.folderId, createdAt: base.createdAt, instrument: base.instrument } : {}),
    ...(!base && kind === 'strings' ? { instrument: 'yayli' } : {}),
    key: r.key,
    tempo: Math.round(r.bpm),
    audio: source,
    staves: r.parts.map((pt) => ({
      id: newId('s'),
      clef: pt.clef,
      name: pt.name,
      ...(pt.calgi ? { calgi: pt.calgi } : {}),
      voices: [{ id: newId('v'), bars: [{ events: pt.events.length ? pt.events : [rest({ base: 1, dots: 0 })] }] }],
    })),
  };
  const { project, info: roadmap } = withRoadmap(rebar(p0, s.meter), s);
  const info: TranscribeInfo = {
    bpm: r.bpm,
    autoBpm: r.autoBpm,
    key: r.key,
    downbeat: r.downbeat,
    shift: 0,
    clef: r.parts[0]?.clef ?? 'G',
    noteCount: r.grid.length,
    mode: 'ensemble',
    parts: r.parts.map((p) => p.name),
    roadmap,
  };
  return { project: { ...project, updatedAt: Date.now() }, info };
}
