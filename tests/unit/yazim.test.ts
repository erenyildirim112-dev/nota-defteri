import createVerovioModule from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';
import { DOMParser } from '@xmldom/xmldom';
import { beforeAll, describe, expect, it } from 'vitest';
import { keyAt, meterAt, metersOf, setKeyChange, setMeterChange, setTempoChange, tempoAt } from '../../src/model/changes';
import { bar, createProject, invalidBars } from '../../src/model/factory';
import { METER_OPTIONS } from '../../src/model/meter';
import { transposeProject } from '../../src/model/transpose';
import type { NoteEvent, Project } from '../../src/model/types';
import { fromMusicXml, toMusicXml } from '../../src/io/musicxml';
import { engrave } from '../../src/render/engraver';
import { projectToMei, projectToMeiLines } from '../../src/render/mei';

let tk: VerovioToolkit;
beforeAll(async () => {
  tk = new VerovioToolkit(await createVerovioModule());
});

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const parse = (s: string) => new DOMParser().parseFromString(s, 'application/xml') as unknown as Document;
const meter = (id: string) => METER_OPTIONS.find((o) => o.id === id)!.meter;
const notes = (p: Project, staff = 0) => p.staves[staff].voices[0].bars.flatMap((b) => b.events).filter((e): e is NoteEvent => e.kind === 'note');

/** İşaretli dört ölçülük ezgi. */
function marked(): Project {
  const p = createProject({ measures: 4, title: 'İşaretler' });
  p.staves[0].voices[0].bars = [
    bar([['C4', '4'], ['D4', '4'], ['E4', '4'], ['F4', '4']]),
    bar([['G4', '8'], ['A4', '8'], ['B4', '8'], ['C5', '8'], ['D5', '2']]),
    bar([['E5', '2'], ['D5', '2']]),
    bar([['C5', '1']]),
  ];
  const ev = (b: number, i: number) => p.staves[0].voices[0].bars[b].events[i] as NoteEvent;
  Object.assign(ev(0, 0), { slur: 'start', hairpin: 'cresc', text: 'dolce', finger: '1', artic: ['down'] });
  Object.assign(ev(0, 3), { slur: 'stop', hairpin: 'stop' });
  Object.assign(ev(1, 0), { graces: [{ pitches: [{ step: 'F', octave: 4, alter: 0 }], slash: true }] });
  Object.assign(ev(1, 4), { ornament: 'tr', slur: 'start' });
  Object.assign(ev(2, 0), { trem: true, gliss: true, artic: ['up', 'harm'] });
  Object.assign(ev(2, 1), { ornament: 'mord', lyric: 'ah', verses: ['oh'] });
  Object.assign(ev(3, 0), { slur: 'stop', ornament: 'turn', hairpin: 'dim' });
  p.measures[1] = { ...p.measures[1], rehearsal: 'A', note: 'nefes al' };
  return p;
}

describe('yeni yazım işaretleri', () => {
  it('MEI: legato, çatal, süsleme, tril/mordan/grupetto, tremolo, gliss, yay, flajole, parmak, yazı, 2. kıta, prova işareti, not', () => {
    const mei = projectToMei(marked());
    expect(count(mei, /<slur /g)).toBe(2);
    expect(mei).toContain('form="cres"');
    expect(mei).toContain('form="dim"');
    expect(mei).toContain('grace="unacc"');
    expect(mei).toContain('<trill ');
    expect(mei).toContain('<mordent ');
    expect(mei).toContain('<turn ');
    expect(mei).toContain('stem.mod="3slash"');
    expect(mei).toContain('<gliss ');
    expect(mei).toContain('artic="dnbow"');
    expect(mei).toContain('artic="upbow harm"');
    expect(mei).toContain('<fing ');
    expect(mei).toContain('dolce');
    expect(mei).toContain('<verse n="2">');
    expect(mei).toContain('<reh ');
    expect(mei).toContain('nefes al');
  });

  it('Verovio hepsini çizer', () => {
    const { svg } = engrave(tk, { mei: projectToMei(marked(), { measuresPerLine: 4 }), width: 900, scale: 40 });
    for (const c of ['slur', 'hairpin', 'trill', 'mordent', 'turn', 'gliss', 'fing', 'dir', 'reh', 'verse', 'artic']) expect(svg).toContain(`class="${c}`);
    expect(count(svg, /class="note[ "]/g)).toBe(12 + 1); // 12 nota + 1 süsleme
  });

  it('satıra bölünen legato bağı iki satırda da çizilir', () => {
    const lines = projectToMeiLines(marked(), 2);
    // 2. ölçüde başlayıp 4. ölçüde biten bağ: ilk satırda satır sonuna, ikincide satır başından.
    expect(lines[0].mei).toMatch(/<slur [^>]*tstamp2="0m\+5"/);
    expect(lines[1].mei).toMatch(/<slur [^>]*tstamp="0"[^>]*endid=/);
    for (const l of lines) expect(engrave(tk, { mei: l.mei, width: 600, scale: 40 }).svg).toContain('class="slur');
  });

  it('MusicXML gidiş-dönüş: tüm işaretler aynı modele döner', () => {
    const p = marked();
    const back = fromMusicXml(toMusicXml(p), parse).project;
    const a = notes(p);
    const b = notes(back);
    expect(b.length).toBe(a.length);
    const pick = (n: NoteEvent) => ({
      slur: n.slur, hairpin: n.hairpin, text: n.text, finger: n.finger, artic: n.artic, ornament: n.ornament, trem: n.trem,
      gliss: n.gliss, verses: n.verses, graces: n.graces?.map((g) => ({ slash: !!g.slash, pitches: g.pitches })),
    });
    expect(b.map(pick)).toEqual(a.map(pick));
    expect(back.measures[1].rehearsal).toBe('A');
  });
});

describe('eser içinde usul, ton ve tempo değişimi', () => {
  const base = () => {
    const p = createProject({ measures: 4 });
    p.staves[0].voices[0].bars = [
      bar([['C4', '2'], ['D4', '2']]),
      bar([['E4', '2'], ['F4', '2']]),
      bar([['G4', '2'], ['A4', '2']]),
      bar([['B4', '2'], ['C5', '2']]),
    ];
    return p;
  };

  it('usul değişimi yalnız kendi bölgesini yeniden ölçüler; sonrası etkilenmez', () => {
    let p = setMeterChange(base(), 3, meter('4/4')); // gereksiz: aynı usul → değişim yazılmaz
    expect(p.measures[3].meter).toBeUndefined();
    p = setMeterChange(base(), 1, meter('2/4'));
    // 2. ve sonrası 2/4: 3 ölçülük içerik 6 ölçü olur.
    expect(p.measures.length).toBe(7);
    expect(metersOf(p).map((m) => m.count)).toEqual([4, 2, 2, 2, 2, 2, 2]);
    expect(invalidBars(p)).toEqual([]);
    // 4. ölçüden sonra yeniden 4/4: yalnız o bölge değişir.
    const q = setMeterChange(p, 3, meter('4/4'));
    expect(metersOf(q).map((m) => m.count)).toEqual([4, 2, 2, 4, 4]); // süre korunur: dört 2/4 = iki 4/4
    expect(invalidBars(q)).toEqual([]);
    expect(notes(q).map((n) => n.pitches[0].step).join('')).toBe('CDEFGABC');
    // Değişimi kaldırınca önceki usul sürer.
    const r = setMeterChange(q, 1, undefined);
    expect(metersOf(r).every((m) => m.count === 4)).toBe(true);
    expect(invalidBars(r)).toEqual([]);
  });

  it('ortadaki bölgenin sonundaki boş ölçüler kaybolmaz', () => {
    const p = base();
    p.staves[0].voices[0].bars[2] = bar([['r', '1']]);
    const q = setMeterChange(setMeterChange(p, 3, meter('3/4')), 1, meter('2/4'));
    expect(invalidBars(q)).toEqual([]);
    const at3 = q.measures.findIndex((m) => m.meter?.count === 3);
    expect(at3).toBe(5); // 2/4'te: EF, (boş 4/4 = iki 2/4) → 1 + 2 + 2
  });

  it('ton ve tempo değişimi; transpoze değişimleri de kaydırır', () => {
    let p = setKeyChange(base(), 2, { fifths: 2, mode: 'major' });
    p = setTempoChange(p, 2, 140);
    expect(keyAt(p, 1).fifths).toBe(0);
    expect(keyAt(p, 3).fifths).toBe(2);
    expect(tempoAt(p, 3)).toBe(140);
    expect(meterAt(p, 3).count).toBe(4);
    const t = transposeProject(p, 2);
    expect(t.key.fifths).toBe(2);
    expect(t.measures[2].key?.fifths).toBe(4);
  });

  it('MEI: satır ortasında scoreDef, satır başında belgenin kendi usulü/tonu; Verovio çizer', () => {
    let p = setMeterChange(base(), 2, meter('3/4'));
    p = setKeyChange(p, 2, { fifths: -3, mode: 'minor' });
    p = setTempoChange(p, 2, 72);
    const one = projectToMei(p);
    expect(one).toMatch(/<scoreDef keysig="3f" meter\.count="3" meter\.unit="4"\/>/);
    expect(one).toContain('mm="72"');
    const { svg } = engrave(tk, { mei: one, width: 900, scale: 40 });
    expect(count(svg, /class="meterSig/g)).toBeGreaterThanOrEqual(2);
    expect(count(svg, /class="keyAccid/g)).toBeGreaterThanOrEqual(3); // üç bemol
    expect(svg).toContain('font-family="Leipzig"'); // tempo yazısındaki dörtlük simgesi
    expect(svg).toContain('class="tempo');
    const lines = projectToMeiLines(p, 2);
    expect(lines[1].mei).toContain('keysig="3f" meter.count="3"');
    expect(lines[1].mei).not.toMatch(/<scoreDef keysig[^>]*\/>/);
  });

  it('MusicXML gidiş-dönüş: usul, ton ve tempo değişimi', () => {
    let p = setMeterChange(base(), 2, meter('9/8'));
    p = setKeyChange(p, 1, { fifths: 1, mode: 'major' });
    p = setTempoChange(p, 3, 100);
    const back = fromMusicXml(toMusicXml(p), parse);
    expect(back.warnings).toEqual([]);
    expect(metersOf(back.project).map((m) => `${m.count}/${m.unit}`)).toEqual(metersOf(p).map((m) => `${m.count}/${m.unit}`));
    expect(back.project.measures[2].meter?.groups).toEqual([2, 2, 2, 3]);
    expect(keyAt(back.project, 1).fifths).toBe(1);
    expect(tempoAt(back.project, 3)).toBe(100);
    expect(invalidBars(back.project)).toEqual([]);
  });
});

describe('çok ölçülük es', () => {
  it('art arda boş ölçüler tek es olur; işaretli ölçü bölmez', () => {
    const p = createProject({ measures: 10 });
    p.staves[0].voices[0].bars[0] = bar([['C4', '1']]);
    p.measures[6] = { ...p.measures[6], rehearsal: 'B' };
    const mei = projectToMei(p, { multiRest: true });
    expect(mei).toContain('<multiRest num="5"/>'); // 2–6
    expect(mei).toMatch(/<multiRest num="4"\/><\/layer><\/staff><reh /); // 7 (B) – 10; prova işareti esin başında
    expect(mei).toMatch(/n="7" right="end"/);
    const { svg } = engrave(tk, { mei, width: 900, scale: 40 });
    expect(svg).toContain('class="multiRest');
  });
});
