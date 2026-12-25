/**
 * Sunucuda (sesnota) parçalara ayrılmış şarkı → partisyon. Girdi, sesnota'nın gerçek çıktısı: yapay bir
 * şarkının (96 BPM, C–Am–F–G, iki kez) vokal, bas ve eşlik parçalarında Basic Pitch'in bulduğu notalar ve
 * akor tanıyıcının akorları (tests/unit/ses/sesnota-ornek.json).
 */
import { describe, expect, it } from 'vitest';
import { parseStemNotes, stemParts } from '../../src/audio/stems';
import { DEFAULT_AUDIO_SETTINGS, resolveKind, transcribe, type AudioSource } from '../../src/audio/transcribe';
import { toMusicXml } from '../../src/io/musicxml';
import { staffTranspose } from '../../src/model/calgi';
import type { MusicEvent, NoteEvent, Project } from '../../src/model/types';
import ornek from './ses/sesnota-ornek.json';

const source = (settings: Partial<AudioSource['settings']> = {}): AudioSource => ({
  name: 'Deneme',
  duration: ornek.sure_sn,
  notes: [],
  stems: parseStemNotes(ornek),
  settings: { ...DEFAULT_AUDIO_SETTINGS, ...settings },
});

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiOf = (e: NoteEvent) => e.pitches.map((p) => 12 * (p.octave + 1) + STEP[p.step] + p.alter);
const events = (p: Project, staff: number) => p.measures.map((_, m) => p.staves[staff].voices[0].bars[m]?.events ?? []);
const notesOf = (bar: MusicEvent[]) => bar.filter((e): e is NoteEvent => e.kind === 'note' && !e.tieNext).map((e) => midiOf(e)[0]);

describe('sunucu çıktısı (notalar.json)', () => {
  it('denetlenir; davul ve boş partiler atlanır', () => {
    const s = parseStemNotes({ ...ornek, partiler: [...ornek.partiler, { ad: 'Davul', parca: 'drums', davul: true, notalar: [[0, 0.1, 36, 100]] }, { ad: 'X', parca: 'piano', notalar: [] }] });
    expect(s.parts.map((p) => p.stem)).toEqual(['vocals', 'bass', 'other']);
    expect(s.tempo).toBe(96);
    expect(s.chords.slice(0, 4).map((c) => c.symbol)).toEqual(['C', 'Am', 'F', 'G']);
    expect(() => parseStemNotes({ hata: 'x' })).toThrow(/tanınmadı/);
    expect(() => parseStemNotes({ ...ornek, bicim: 'sesnota-notalar/9' })).toThrow(/desteklenmiyor/);
  });

  it('porte sırası, adları, anahtarları ve çalgıları', () => {
    const { fixed } = stemParts(parseStemNotes(ornek));
    expect(fixed).toEqual([
      { name: 'Vokal', clef: 'G' },
      { name: 'Eşlik', clef: 'G' },
      { name: 'Bas', clef: 'F', calgi: 'bas-gitar' },
    ]);
    expect(stemParts(parseStemNotes(ornek), false).fixed.map((f) => f.name)).toEqual(['Vokal', 'Bas']);
    // Erkek vokali: Sol anahtarında bir oktav yukarı yazılan tenor
    const low = parseStemNotes({ ...ornek, partiler: [{ ad: 'Vokal', parca: 'vocals', notalar: ornek.partiler[0].notalar.map(([a, b, m, v]) => [a, b, m - 17, v]) }] });
    expect(stemParts(low).fixed[0]).toEqual({ name: 'Vokal', clef: 'G', calgi: 'ses-tenor' });
  });
});

describe('partisyon', () => {
  const { project, info } = transcribe(source({ trafik: false }));

  it('tempo, ton, ölçü sayısı', () => {
    expect(resolveKind(source())).toBe('ensemble');
    expect(info.mode).toBe('ensemble');
    expect(info.parts).toEqual(['Vokal', 'Eşlik', 'Bas']);
    expect(project.tempo).toBe(96);
    expect(project.key.fifths).toBe(0);
    expect(project.measures.length).toBe(8);
    expect(project.folderId).toBe('sesten-nota');
    expect(project.staves.map((s) => s.calgi)).toEqual([undefined, undefined, 'bas-gitar']);
    expect(staffTranspose(project.staves[2])).toBe(12);
  });

  it('vokal ezgisi ölçü ölçü doğru yerde', () => {
    const v = events(project, 0);
    const MELODY = [[72, 74, 76, 79], [76, 74, 72, 69], [69, 72, 77, 76], [74, 71, 67, 71]];
    for (let m = 0; m < 8; m++) expect(notesOf(v[m]), `ölçü ${m + 1}`).toEqual(MELODY[m % 4]);
    // dörtlükler
    expect(v[0].every((e) => e.dur.base === 4)).toBe(true);
  });

  it('bas ikilik notalarla, akorlar en üst portede ölçü başlarında', () => {
    const b = events(project, 2);
    expect(notesOf(b[0])).toEqual([48, 48]);
    expect(notesOf(b[1])).toEqual([45, 45]);
    // Vuruştan biraz önce bırakılan bas notaları es yazılmaz: her ölçüde iki ikilik.
    for (let m = 0; m < 8; m++) expect(b[m].map((e) => `${e.kind}${e.dur.base}${e.dur.dots ? '.' : ''}`), `bas, ölçü ${m + 1}`).toEqual(['note2', 'note2']);
    const chords = events(project, 0).map((bar) => bar.filter((e) => e.chord).map((e) => e.chord));
    expect(chords).toEqual([['C'], ['Am'], ['F'], ['G'], ['C'], ['Am'], ['F'], ['G']]);
    // Yalnız en üst portede
    expect(project.staves.slice(1).some((s) => s.voices[0].bars.some((bar) => bar.events.some((e) => e.chord)))).toBe(false);
  });

  it('eşlik akor olarak, hayaletsiz', () => {
    const e = events(project, 1);
    const first = e[0].find((x): x is NoteEvent => x.kind === 'note')!;
    expect(midiOf(first).sort()).toEqual([60, 64, 67]);
    expect(e.flat().filter((x): x is NoteEvent => x.kind === 'note').flatMap(midiOf).every((m) => m < 84)).toBe(true);
  });

  it('trafik: tekrar eden ölçüler röprizle yazılır', () => {
    const t = transcribe(source());
    expect(t.info.roadmap).not.toBeNull();
    expect(t.project.measures.length).toBe(4);
  });

  it('eşlik kapatılınca iki porte; yeniden ayar aynı eseri korur', () => {
    const t = transcribe(source({ trafik: false, eslik: false }), project);
    expect(t.project.id).toBe(project.id);
    expect(t.project.staves.map((s) => s.name)).toEqual(['Vokal', 'Bas']);
  });

  it('tempo ½ ve ölçü başı kaydırması', () => {
    const half = transcribe(source({ trafik: false, tempoFactor: 0.5 }));
    expect(half.project.tempo).toBe(48);
    const shifted = transcribe(source({ trafik: false, downbeatShift: 4 }));
    expect(shifted.info.downbeat).not.toBe(info.downbeat);
  });

  it('MusicXML: partiler, akor sembolleri, bas gitarın yazılı perdesi', () => {
    const xml = toMusicXml(project);
    expect(xml.match(/<score-part /g)?.length).toBe(3);
    expect(xml).toContain('<part-name>Bas</part-name>');
    expect(xml.match(/<harmony/g)?.length).toBe(8);
    expect(xml).toMatch(/<transpose>[\s\S]*?<octave-change>-1<\/octave-change>/);
  });

  it('uzun şarkı (4 dk) makul sürede yazılır', () => {
    const base = parseStemNotes(ornek);
    const len = 20.0;
    const long = {
      ...base,
      parts: base.parts.map((p) => ({ ...p, notes: Array.from({ length: 12 }, (_, k) => p.notes.map(([a, b, m, v]) => [a + k * len, b + k * len, m, v] as [number, number, number, number])).flat() })),
      chords: Array.from({ length: 12 }, (_, k) => base.chords.map((c) => ({ ...c, on: c.on + k * len, off: c.off + k * len }))).flat(),
    };
    const t0 = performance.now();
    const r = transcribe({ ...source({ trafik: false }), stems: long });
    expect(performance.now() - t0).toBeLessThan(8000);
    expect(r.project.measures.length).toBeGreaterThanOrEqual(95);
  });
});
