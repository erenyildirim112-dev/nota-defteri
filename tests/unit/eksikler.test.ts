import { describe, expect, it } from 'vitest';
import { meterAt, metersOf, setMeterChange, setTempoChange } from '../../src/model/changes';
import { clearMeasures, copyMeasures, deleteMeasures, duplicateMeasures, pasteMeasures } from '../../src/model/clip';
import { changeDuration, getEvent, nextRehearsal, setMeasureText, setVerse, toggleSlur } from '../../src/model/edit';
import { bar, createProject, invalidBars } from '../../src/model/factory';
import { METER_OPTIONS } from '../../src/model/meter';
import type { NoteEvent, Project } from '../../src/model/types';
import { toMidi } from '../../src/io/midi';
import { beatsOf, buildTimeline, clockOf } from '../../src/play/timeline';
import { apply, initialEditor } from '../../src/ui/editor';

const meter = (id: string) => METER_OPTIONS.find((o) => o.id === id)!.meter;
const ev = (p: Project, b: number, i: number, staff = 0) => p.staves[staff].voices[0].bars[b].events[i] as NoteEvent;

function tune(): Project {
  const p = createProject({ measures: 4, title: 'Ezgi' });
  p.staves[0].voices[0].bars = [
    bar([['C4', '4'], ['D4', '4'], ['E4', '4'], ['F4', '4']]),
    bar([['G4', '2'], ['A4', '2']]),
    bar([['B4', '1']]),
    bar([['C5', '1']]),
  ];
  return p;
}

describe('çalma: tempo, usul değişimi, ikinci ses, süslemeler', () => {
  it('tempo değişimi saat dönüşümüne girer', () => {
    const p = setTempoChange(tune(), 2, 120);
    const tl = buildTimeline(p);
    expect(tl.tempos).toEqual([
      { at: 0, bpm: p.tempo },
      { at: 2 * 1920, bpm: 120 },
    ]);
    const sec = clockOf(tl);
    const t2 = (2 * 1920 / 480) * (60 / p.tempo);
    expect(sec(2 * 1920)).toBeCloseTo(t2, 6);
    expect(sec(3 * 1920)).toBeCloseTo(t2 + 4 * 0.5, 6);
    // Çalışma hızı %50: süreler iki katı.
    expect(clockOf(tl, 0.5)(3 * 1920)).toBeCloseTo(2 * (t2 + 2), 6);
  });

  it('usul değişen ölçülerde başlangıçlar kendi uzunluğuyla toplanır', () => {
    const p = setMeterChange(tune(), 2, meter('3/4'));
    expect(meterAt(p, 2).count).toBe(3);
    const tl = buildTimeline(p);
    const starts = [...new Set(tl.marks.map((m) => m.bar))].map((b) => tl.marks.find((m) => m.bar === b)!.at);
    // 0, 1920, 3840 sonra 3/4 ölçüler: 3840+1440 …
    expect(starts.slice(0, 4)).toEqual([0, 1920, 3840, 3840 + 1440]);
    expect(invalidBars(p)).toEqual([]);
    // Usul değişiminden sonra vuruşlar 3'lü.
    const strong = tl.beats.filter((b) => b.strong).map((b) => b.at);
    expect(strong.slice(0, 4)).toEqual([0, 1920, 3840, 5280]);
  });

  it('ikinci ses çalınır, susturulan porte çalınmaz', () => {
    const p = tune();
    p.staves[0].voices.push({ id: 'v2', bars: [bar([['C3', '1']]), bar([['C3', '1']]), bar([['C3', '1']]), bar([['C3', '1']])] });
    const tl = buildTimeline(p);
    expect(tl.notes.filter((n) => n.midi[0] === 48)).toHaveLength(4);
    expect(buildTimeline(p, { mute: [0] }).notes).toHaveLength(0);
  });

  it('süsleme notası, tril, tremolo ve glissando', () => {
    const p = tune();
    Object.assign(ev(p, 0, 0), { graces: [{ pitches: [{ step: 'B', octave: 3, alter: 0 }], slash: true }] });
    Object.assign(ev(p, 1, 0), { ornament: 'tr' });
    Object.assign(ev(p, 2, 0), { trem: true });
    Object.assign(ev(p, 1, 1), { gliss: true });
    const tl = buildTimeline(p);
    const first = tl.notes.filter((n) => n.at < 480);
    expect(first.map((n) => n.midi[0])).toEqual([59, 60]);
    expect(first[1].at).toBe(60);
    // Tril: G4 ile A4 (67/69) sırayla, ikilik boyunca otuz ikilikler.
    const tr = tl.notes.filter((n) => n.at >= 1920 && n.at < 2880);
    expect(tr.length).toBe(16);
    expect(new Set(tr.map((n) => n.midi[0]))).toEqual(new Set([67, 69]));
    // Tremolo: B4 birlik boyunca tekrar.
    expect(tl.notes.filter((n) => n.at >= 3840 && n.at < 5760 && n.midi[0] === 71).length).toBe(32);
    // Glissando: A4'ten sonraki notaya (B4) kayar.
    const a4 = tl.notes.find((n) => n.midi[0] === 69 && n.at === 2880)!;
    expect(a4.glideTo).toEqual([71]);
  });

  it('legato bağı ve çatal gürlüğü', () => {
    const p = tune();
    Object.assign(ev(p, 0, 0), { slur: 'start', hairpin: 'cresc' });
    Object.assign(ev(p, 0, 3), { slur: 'stop', dyn: 'f' });
    const tl = buildTimeline(p);
    const firstBar = tl.notes.filter((n) => n.at < 1920);
    expect(firstBar.every((n) => n.legato)).toBe(true);
    // Crescendo: gürlük artar (güçlü vuruş vurgusu dışında).
    expect(firstBar[2].velocity).toBeGreaterThan(firstBar[1].velocity);
    expect(tl.notes.find((n) => n.at === 1920)!.legato).toBeUndefined();
  });

  it('usul vuruşu kalıbı metronoma yazılır', () => {
    const p = { ...tune(), usul: ['düm', '', 'tek', 'ke'] as ('düm' | 'tek' | 'ke' | '')[] };
    const tl = buildTimeline(p);
    expect(tl.beats.slice(0, 3).map((b) => b.stroke)).toEqual(['düm', 'tek', 'ke']);
    expect(beatsOf(meter('4/4')).length).toBe(4);
  });

  it('MIDI dosyasında tempo ve usul değişimleri', () => {
    let p = setTempoChange(tune(), 2, 120);
    p = setMeterChange(p, 3, meter('3/4'));
    const bytes = toMidi(p);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    expect(hex.match(/ff5103/g)?.length).toBe(2);
    expect(hex.match(/ff5804/g)?.length).toBe(2);
  });
});

describe('ölçü seçimi: kopyala, yapıştır, sil, çoğalt', () => {
  it('kopyala-yapıştır kimlikleri yeniler ve sona ölçü ekler', () => {
    const p = tune();
    const clip = copyMeasures(p, { from: 0, to: 1 });
    const q = pasteMeasures(p, 3, clip);
    expect(q.measures).toHaveLength(5);
    expect(ev(q, 3, 0).pitches[0].step).toBe('C');
    expect(ev(q, 4, 1).pitches[0].step).toBe('A');
    expect(ev(q, 3, 0).id).not.toBe(ev(p, 0, 0).id);
    expect(q.measures[4].right).toBe('end');
    expect(q.measures[3].right).toBe('single');
    expect(invalidBars(q)).toEqual([]);
  });

  it('usulü farklı ölçüye yapıştırma reddedilir', () => {
    const p = setMeterChange(tune(), 2, meter('3/4'));
    const clip = copyMeasures(p, { from: 0, to: 0 });
    expect(() => pasteMeasures(p, 2, clip)).toThrow(/usulü farklı/);
  });

  it('boşalt, sil ve çoğalt', () => {
    const p = tune();
    const c = clearMeasures(p, { from: 1, to: 0 });
    expect(c.staves[0].voices[0].bars[0].events.every((e) => e.kind === 'rest')).toBe(true);
    const d = deleteMeasures(p, { from: 1, to: 2 });
    expect(d.measures).toHaveLength(2);
    expect(ev(d, 1, 0).pitches[0].octave).toBe(5);
    // Hepsini silmek boşaltır.
    expect(deleteMeasures(p, { from: 0, to: 3 }).measures).toHaveLength(4);
    const u = duplicateMeasures(p, { from: 1, to: 1 });
    expect(u.project.measures).toHaveLength(5);
    expect(u.range).toEqual({ from: 2, to: 2 });
    expect(ev(u.project, 2, 1).pitches[0].step).toBe('A');
    expect(invalidBars(u.project)).toEqual([]);
  });

  it('silinen ölçüdeki usul değişimi sonrakine taşınır', () => {
    const p0 = createProject({ measures: 6 });
    const p = setMeterChange(p0, 2, meter('3/4'));
    const d = deleteMeasures(p, { from: 2, to: 2 });
    // Dört 4/4'lük süre altı 3/4'lük ölçüye dağılmıştı; biri silinince kalanlar yine 3/4.
    expect(metersOf(d).map((m) => m.count)).toEqual([4, 4, ...Array(p.measures.length - 3).fill(3)]);
    const d0 = deleteMeasures(p, { from: 0, to: 2 });
    expect(d0.meter.count).toBe(3);
    expect(d0.measures[0].meter).toBeUndefined();
  });

  it('düzenleyici: seç, genişlet, transpoze, kopyala, yapıştır', () => {
    const p = tune();
    let ed = { ...initialEditor(p), active: true };
    let r = apply(p, ed, { type: 'select' });
    r = apply(r.project, r.ed, { type: 'right' });
    expect(r.ed.range).toEqual({ from: 0, to: 1 });
    r = apply(r.project, r.ed, { type: 'up' });
    expect(ev(r.project, 0, 0).pitches[0].step).toBe('D');
    expect(ev(r.project, 1, 1).pitches[0].step).toBe('B');
    r = apply(r.project, r.ed, { type: 'copy' });
    expect(r.message).toMatch(/2 ölçü kopyalandı/);
    ed = { ...r.ed, range: null, pos: { bar: 2, tick: 0 } };
    r = apply(r.project, ed, { type: 'paste' });
    expect(ev(r.project, 2, 0).pitches[0].step).toBe('D');
    expect(r.ed.range).toEqual({ from: 2, to: 3 });
    // Seçimde artikülasyon her notaya.
    r = apply(r.project, r.ed, { type: 'artic', value: 'stacc' });
    expect(r.project.staves[0].voices[0].bars[2].events.every((e) => e.artic?.includes('stacc'))).toBe(true);
    // Başka komut seçimi kapatır.
    r = apply(r.project, r.ed, { type: 'escape' });
    expect(r.ed.range).toBeNull();
  });
});

describe('işaret komutları', () => {
  it('legato bağı: başlat, sonra açık bağı bitir', () => {
    let p = tune();
    p = toggleSlur(p, { bar: 0, tick: 0 });
    p = toggleSlur(p, { bar: 1, tick: 0 });
    expect(ev(p, 0, 0).slur).toBe('start');
    expect(ev(p, 1, 0).slur).toBe('stop');
    p = toggleSlur(p, { bar: 0, tick: 0 });
    expect(ev(p, 0, 0).slur).toBeUndefined();
  });

  it('süre değişince işaretler kalır', () => {
    let p = tune();
    Object.assign(ev(p, 1, 0), { ornament: 'tr', slur: 'start', text: 'dolce' });
    p = changeDuration(p, { bar: 1, tick: 0 }, { base: 4, dots: 0 });
    const e = getEvent(p, { bar: 1, tick: 0 })!.e as NoteEvent;
    expect([e.ornament, e.slur, e.text]).toEqual(['tr', 'start', 'dolce']);
  });

  it('kıtalar, prova harfi ve icracı notu', () => {
    let p = tune();
    p = setVerse(p, { bar: 0, tick: 0 }, 1, 'bir');
    p = setVerse(p, { bar: 0, tick: 0 }, 3, 'üç');
    expect(ev(p, 0, 0).lyric).toBe('bir');
    expect(ev(p, 0, 0).verses).toEqual(['', 'üç']);
    p = setVerse(p, { bar: 0, tick: 0 }, 3, '');
    expect(ev(p, 0, 0).verses).toBeUndefined();
    p = setMeasureText(p, 0, 'rehearsal', 'A');
    expect(nextRehearsal(p, 2)).toBe('B');
    p = setMeasureText(p, 1, 'note', 'nefes al');
    expect(p.measures[1].note).toBe('nefes al');
    p = setMeasureText(p, 1, 'note', '  ');
    expect(p.measures[1].note).toBeUndefined();
  });

  it('düzenleyici: süsleme notası ve tril komutları', () => {
    const p = tune();
    const ed = { ...initialEditor(p), active: true, selected: true, pos: { bar: 0, tick: 0 } };
    let r = apply(p, ed, { type: 'grace', dir: 1, slash: true });
    expect(ev(r.project, 0, 0).graces?.[0].pitches[0].step).toBe('D');
    r = apply(r.project, r.ed, { type: 'ornament', value: 'mord' });
    expect(ev(r.project, 0, 0).ornament).toBe('mord');
    r = apply(r.project, r.ed, { type: 'measureText', field: 'rehearsal' });
    expect(r.project.measures[0].rehearsal).toBe('A');
    r = apply(r.project, { ...r.ed, pos: { bar: 2, tick: 0 } }, { type: 'meterChange', meter: meter('3/4') });
    expect(meterAt(r.project, 2).count).toBe(3);
    expect(invalidBars(r.project)).toEqual([]);
  });
});
