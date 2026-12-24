/**
 * Sesten nota trafiği: tekrar eden bölümler röpriz, 1./2. dolap, D.C./D.S. al Fine ve al Coda ile yazılır.
 * Her durumda kısaltılmış eser çalındığında açık yazımla aynı ölçü sırasını vermelidir.
 */
import { describe, expect, it } from 'vitest';
import { applyRoadmap } from '../../src/audio/roadmap';
import { analyze, DEFAULT_AUDIO_SETTINGS, transcribe } from '../../src/audio/transcribe';
import { eventTicks } from '../../src/model/duration';
import { createProject, note, rest } from '../../src/model/factory';
import { midi } from '../../src/model/pitch';
import { spellMidi } from '../../src/audio/key';
import type { Bar, Project } from '../../src/model/types';
import { measureOrder } from '../../src/play/timeline';
import { HUMAN, synthesize, type Melody } from './ses/synth';

const KEY = { fifths: 0, mode: 'major' as const };
const Q = { base: 4 as const, dots: 0 as const };

/** Ölçü adından belirlenimli bir ezgi: dört dörtlük (adı aynı olan ölçüler aynıdır). */
function barOf(name: string, change = -1): Bar {
  let h = 7;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 1000003;
  return {
    events: [0, 1, 2, 3].map((k) => {
      const m = 60 + ((h >> (k * 3)) % 12) + (k === change ? 1 : 0);
      return note(spellMidi(m, KEY), Q);
    }),
  };
}

/** Bölümlerden eser: "A" → a1…a4 ölçüleri. */
function song(sections: [string, number][], staves = 1, tweak?: (bar: number) => number): Project {
  const names = sections.flatMap(([s, n]) => Array.from({ length: n }, (_, i) => `${s}${i + 1}`));
  const p = createProject({ measures: names.length });
  p.measures[p.measures.length - 1].right = 'end';
  const staff = p.staves[0];
  p.staves = Array.from({ length: staves }, (_, si) => ({
    ...staff,
    id: `s${si}`,
    voices: [{ id: `v${si}`, bars: names.map((n, bi) => barOf(n + si, tweak ? tweak(bi) : -1)) }],
  }));
  return p;
}

/** Çalınan sıra: her ölçünün perdeleri */
function played(p: Project): string[] {
  return measureOrder(p).map((m) => p.staves.map((s) => s.voices[0].bars[m].events.map((e) => (e.kind === 'note' ? e.pitches.map(midi).join('+') : 'r')).join(',')).join('|'));
}

function plain(p: Project): string[] {
  return p.measures.map((_, m) => p.staves.map((s) => s.voices[0].bars[m].events.map((e) => (e.kind === 'note' ? e.pitches.map(midi).join('+') : 'r')).join(',')).join('|'));
}

describe('trafik: röpriz, dolap, D.C./D.S.', () => {
  it('art arda iki kez çalınan bölüm röprizle yazılır', () => {
    const p = song([['A', 4], ['A', 4], ['B', 2]]);
    const { project: q, info } = applyRoadmap(p);
    expect(info?.repeats).toBe(1);
    expect(q.measures.length).toBe(6);
    expect(q.measures[3].right).toBe('repeat-end');
    expect(q.measures[0].left).toBeUndefined(); // eserin başında ‖: yazılmaz
    expect(played(q)).toEqual(plain(p));
    expect(info?.summary).toBe('1 röpriz');
  });

  it('sonu farklı tekrar 1. ve 2. dolapla yazılır', () => {
    const p = song([['I', 2], ['A', 4], ['X', 1], ['A', 4], ['Y', 1], ['B', 2]]);
    const { project: q, info } = applyRoadmap(p);
    expect(info?.voltas).toBe(1);
    expect(q.measures.length).toBe(10);
    expect(q.measures[2].left).toBe('repeat-start');
    expect(q.measures[6]).toMatchObject({ ending: 1, right: 'repeat-end' });
    expect(q.measures[7]).toMatchObject({ ending: 2 });
    expect(played(q)).toEqual(plain(p));
    expect(info?.summary).toContain('1. ve 2. dolap');
  });

  it('ardışık röprizler :‖: ile birleşir', () => {
    const p = song([['A', 2], ['A', 2], ['B', 2], ['B', 2]]);
    const { project: q } = applyRoadmap(p);
    expect(q.measures.length).toBe(4);
    expect(q.measures[1].right).toBe('repeat-both');
    expect(q.measures[3].right).toBe('repeat-end');
    expect(played(q)).toEqual(plain(p));
  });

  it('girişten sonraki bölüme dönüş D.S. (senyö) al Fine olur', () => {
    const p = song([['I', 2], ['S', 4], ['T', 4], ['S', 4]]);
    const { project: q, info } = applyRoadmap(p);
    expect(info?.jump).toBe('ds-fine');
    expect(q.measures.length).toBe(10);
    expect(q.measures[2].sign).toBe('segno');
    expect(q.measures[5]).toMatchObject({ jump: 'fine', right: 'end' });
    expect(q.measures[9].jump).toBe('ds-fine');
    expect(played(q)).toEqual(plain(p));
    expect(info?.summary).toBe('D.S. (senyö) al Fine');
  });

  it('başa dönüp başka bir sonla biten eser D.C. al Coda olur (ara bölüm dolap için uzun)', () => {
    const p = song([['A', 4], ['B', 6], ['A', 4], ['K', 2]]);
    const { project: q, info } = applyRoadmap(p);
    expect(info?.jump).toBe('dc-coda');
    expect(q.measures.length).toBe(12);
    expect(q.measures[3].jump).toBe('to-coda');
    expect(q.measures[9]).toMatchObject({ jump: 'dc-coda', right: 'double' });
    expect(q.measures[10].sign).toBe('coda');
    expect(played(q)).toEqual(plain(p));
  });

  it('kısa ara bölümle dönüş dolaplı röpriz olur (daha sade)', () => {
    const p = song([['A', 4], ['B', 4], ['A', 4], ['K', 2]]);
    const { project: q, info } = applyRoadmap(p);
    expect(info).toMatchObject({ repeats: 1, voltas: 1 });
    expect(q.measures.length).toBe(10);
    expect(played(q)).toEqual(plain(p));
  });

  it('şarkı biçimi: röprizli kıta + nakarat, sonra D.S. al Fine', () => {
    // Giriş, kıta (röprizli), nakarat, ara, nakarat
    const p = song([['G', 2], ['K', 4], ['K', 4], ['N', 4], ['R', 2], ['N', 4]]);
    const { project: q, info } = applyRoadmap(p);
    expect(played(q)).toEqual(plain(p));
    expect(info?.repeats).toBe(1);
    expect(info?.jump).toBe('ds-fine');
    expect(q.measures.length).toBe(12);
  });

  it('küçük çeviri farkı (bir nota) tekrarı bozmaz; ilk geçiş yazılır', () => {
    // İkinci geçişin 2. ölçüsünde bir nota yarım ses farklı.
    const p = song([['A', 4], ['A', 4], ['B', 2]], 1, (b) => (b === 5 ? 2 : -1));
    const { project: q, info } = applyRoadmap(p);
    expect(info?.repeats).toBe(1);
    expect(q.measures.length).toBe(6);
    expect(plain(q)[1]).toBe(plain(p)[1]);
  });

  it('tekrarı olmayan eser ve esli ölçüler değişmez', () => {
    const p = song([['A', 3], ['B', 3], ['C', 3]]);
    expect(applyRoadmap(p).info).toBeNull();
    const empty = createProject({ measures: 8 });
    expect(applyRoadmap(empty).info).toBeNull();
  });

  it('partisyon: bütün partiler tekrar ediyorsa röpriz; bir parti farklıysa açık yazılır', () => {
    const p = song([['A', 4], ['A', 4]], 3);
    const { project: q } = applyRoadmap(p);
    expect(q.measures.length).toBe(4);
    for (const s of q.staves) expect(s.voices[0].bars.length).toBe(4);
    expect(played(q)).toEqual(plain(p));
    const diff = song([['A', 4], ['A', 4]], 2);
    // ikinci partinin ikinci geçişi tamamen farklı
    diff.staves[1].voices[0].bars = diff.staves[1].voices[0].bars.map((b, i) => (i >= 4 ? barOf(`Z${i}`) : b));
    expect(applyRoadmap(diff).info).toBeNull();
  });

  it('elle konmuş işaretler varsa dokunulmaz', () => {
    const p = song([['A', 4], ['A', 4]]);
    p.measures[1].jump = 'fine';
    expect(applyRoadmap(p).info).toBeNull();
  });

  it('kayıttan: tekrarlı ezgi trafikli yazılır, çalınca açık yazımla aynı; "Tek düze" seçilince açık yazılır', () => {
    const A: [number, number][] = [
      [60, 1], [62, 1], [64, 1], [65, 1],
      [67, 2], [65, 1], [64, 1],
      [62, 1], [64, 1], [62, 1], [60, 1],
      [59, 2], [55, 2],
    ];
    const B: [number, number][] = [
      [64, 1], [65, 1], [67, 2],
      [69, 1], [67, 1], [65, 2],
      [64, 1], [62, 1], [60, 1], [59, 1],
      [60, 4],
    ];
    const m: Melody = { name: 'röprizli', bpm: 100, meter: { count: 4, unit: 4, groups: [1, 1, 1, 1] }, notes: [...A, ...A, ...B] };
    const { samples } = synthesize(m, HUMAN, 3);
    const source = { name: 'Röprizli', duration: 30, notes: analyze(samples), settings: { ...DEFAULT_AUDIO_SETTINGS, meter: m.meter, bpm: 100 } };
    const open = transcribe({ ...source, settings: { ...source.settings, trafik: false } });
    expect(open.info.roadmap).toBeNull();
    expect(open.project.measures.some((x) => x.right === 'repeat-end')).toBe(false);
    const { project, info } = transcribe(source);
    expect(info.roadmap, `açık yazım ${open.project.measures.length} ölçü`).not.toBeNull();
    expect(info.roadmap!.repeats).toBeGreaterThanOrEqual(1);
    expect(project.measures.length).toBeLessThan(open.project.measures.length);
    expect(measureOrder(project).length).toBe(open.project.measures.length);
    // Her ölçünün süresi tam (bağlar düzgün)
    const M = 1920;
    for (const b of project.staves[0].voices[0].bars) expect(b.events.reduce((s, e) => s + eventTicks(e), 0)).toBe(M);
    void rest;
  });
});
