import createVerovioModule from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';
import { DOMParser } from '@xmldom/xmldom';
import { beforeAll, describe, expect, it } from 'vitest';
import { applyOps } from '../../src/command/apply';
import { fromMusicXml, toMusicXml } from '../../src/io/musicxml';
import { validateProject } from '../../src/io/validate';
import { CALGILAR, calgiById, describeTranspose, guessCalgi, musicXmlTranspose, pitchName, staffTranspose } from '../../src/model/calgi';
import { setKeyChange } from '../../src/model/changes';
import { bar, createProject, invalidBars } from '../../src/model/factory';
import { keyName, midi, pitchLabel } from '../../src/model/pitch';
import { sampleProject } from '../../src/model/sample';
import { staffNames } from '../../src/model/staves';
import type { NoteEvent, Project, Staff } from '../../src/model/types';
import { bestOctave, fromView, hasTransposing, rangeIssues, setStaffCalgi, staffKeyAt, toView, viewShifts } from '../../src/model/yazili';
import { projectToMei, projectToMeiLines } from '../../src/render/mei';
import { apply, initialEditor, type Command, type EditorState } from '../../src/ui/editor';

const parse = (s: string) => new DOMParser().parseFromString(s, 'application/xml') as unknown as Document;
const notes = (p: Project, staff = 0) => p.staves[staff].voices[0].bars.flatMap((b) => b.events).filter((e): e is NoteEvent => e.kind === 'note');
const ms = (p: Project, staff = 0) => notes(p, staff).map((n) => midi(n.pitches[0]));
const labels = (p: Project, staff = 0) => notes(p, staff).map((n) => pitchLabel(n.pitches[0]));

/** Değiştiricili, iki ölçülük ezgi (konser perdesi). */
function melody(fifths = 0): Project {
  const pr = createProject({ measures: 2, title: 'Ezgi' });
  pr.key = { fifths, mode: 'major' };
  pr.staves[0].voices[0].bars = [
    bar([['C5', '4'], ['D5', '8'], ['E5', '8'], ['F#5', '4'], ['Bb4', '4']]),
    bar([['G4', '4', { chord: 'Am7' }], ['A4', '4'], ['C#5', '4'], ['D5', '4']]),
  ];
  return pr;
}

/** Dört partili topluluk: keman, Si♭ klarnet, Fa korno, Mi♭ alto saksafon (konser Fa majör). */
function ensemble(): Project {
  const base = melody(-1);
  const st = (calgi: string, name?: string): Staff => ({ ...structuredClone(base.staves[0]), id: `s-${calgi}`, calgi, ...(name ? { name } : {}) });
  return { ...base, staves: [st('keman', 'Keman'), st('klarnet-sib'), st('korno'), st('alto-sax')] };
}

describe('çalgı kütüphanesi', () => {
  it('kimlikler tek, aralıklar ve ses aralıkları makul', () => {
    expect(new Set(CALGILAR.map((c) => c.id)).size).toBe(CALGILAR.length);
    for (const c of CALGILAR) {
      expect(Math.abs(c.transpose), c.id).toBeLessThanOrEqual(24);
      if (c.range) expect(c.range[0], c.id).toBeLessThan(c.range[1]);
    }
  });

  it('çalgının ses tonu adı (yazılı Do neyi çalar) ve açıklama', () => {
    const name = (id: string) => pitchName(calgiById(id)!.transpose);
    expect(name('klarnet-sib')).toBe('Si♭');
    expect(name('trompet-sib')).toBe('Si♭');
    expect(name('alto-sax')).toBe('Mi♭');
    expect(name('tenor-sax')).toBe('Si♭');
    expect(name('bariton-sax')).toBe('Mi♭');
    expect(name('korno')).toBe('Fa');
    expect(name('klarnet-la')).toBe('La');
    expect(name('klarnet-mib')).toBe('Mi♭');
    expect(name('klarnet-sol')).toBe('Sol');
    expect(describeTranspose(0)).toBe('Yazıldığı gibi duyulur');
    expect(describeTranspose(2)).toContain('büyük ikili yukarı');
    expect(describeTranspose(14)).toContain('bir oktav ve büyük ikili yukarı');
    expect(describeTranspose(12)).toContain('bir oktav yukarı');
    expect(describeTranspose(-12)).toContain('bir oktav aşağı');
    expect(describeTranspose(-3)).toContain('küçük üçlü aşağı');
  });

  it('MusicXML <transpose> değerleri (yazılana eklenince duyulan)', () => {
    expect(musicXmlTranspose(2)).toEqual({ chromatic: -2, diatonic: -1, octave: 0 });
    expect(musicXmlTranspose(9)).toEqual({ chromatic: -9, diatonic: -5, octave: 0 });
    expect(musicXmlTranspose(7)).toEqual({ chromatic: -7, diatonic: -4, octave: 0 });
    expect(musicXmlTranspose(14)).toEqual({ chromatic: -2, diatonic: -1, octave: -1 });
    expect(musicXmlTranspose(21)).toEqual({ chromatic: -9, diatonic: -5, octave: -1 });
    expect(musicXmlTranspose(12)).toEqual({ chromatic: 0, diatonic: 0, octave: -1 });
    expect(musicXmlTranspose(-3)).toEqual({ chromatic: 3, diatonic: 2, octave: 0 });
    expect(musicXmlTranspose(-12)).toEqual({ chromatic: 0, diatonic: 0, octave: 1 });
  });

  it('dışarıdan gelen parti adına ve aralığına göre çalgı', () => {
    expect(guessCalgi('Trumpet in Bb', 2)).toEqual({ calgi: 'trompet-sib' });
    expect(guessCalgi('Horn in F', 7)).toEqual({ calgi: 'korno' });
    expect(guessCalgi('Alto Saxophone', 9)).toEqual({ calgi: 'alto-sax' });
    expect(guessCalgi('Tenor Saxophone', 14)).toEqual({ calgi: 'tenor-sax' });
    expect(guessCalgi('Clarinet in A', 3)).toEqual({ calgi: 'klarnet-la' });
    expect(guessCalgi('Guitar', 12)).toEqual({ calgi: 'gitar' });
    expect(guessCalgi('Parti 1', 2)).toEqual({ calgi: 'klarnet-sib' });
    expect(guessCalgi('Bilinmeyen', 4)).toEqual({ calgi: 'ozel', transpose: 4 });
    expect(guessCalgi('Flute', 0)).toEqual({ calgi: 'flut' });
    expect(guessCalgi('Bassoon', 0)).toEqual({ calgi: 'fagot' });
    expect(guessCalgi('Violin I', 0)).toEqual({ calgi: 'keman' });
    expect(guessCalgi('Ezgi', 0)).toEqual({});
  });
});

describe('yazılı perde görünümü', () => {
  it('gösterim kipleri: konserde oktav çalgıları kendi oktavında; yazılıda her porte kendi aralığıyla; tek çalgı için hepsi', () => {
    const pr = ensemble();
    pr.staves.push({ ...structuredClone(pr.staves[0]), id: 's-git', name: 'Gitar', calgi: 'gitar' });
    expect(viewShifts(pr, { mode: 'konser' })).toEqual([0, 0, 0, 0, 12]);
    expect(viewShifts(pr, { mode: 'yazili' })).toEqual([0, 2, 7, 9, 12]);
    expect(viewShifts(pr, { mode: 'calgi', calgi: 'trompet-sib', octave: -1 })).toEqual([-10, -10, -10, -10, -10]);
    expect(hasTransposing(pr)).toBe(true);
    expect(hasTransposing(melody())).toBe(false);
  });

  it('porte başına yazılı ton ve perde; eserin konser tonu değişmez', () => {
    const pr = ensemble();
    const v = toView(pr, viewShifts(pr, { mode: 'yazili' }));
    expect(keyName(v.key)).toBe('Fa majör');
    expect([0, 1, 2, 3].map((s) => keyName(staffKeyAt(v, s, 0)))).toEqual(['Fa majör', 'Sol majör', 'Do majör', 'Re majör']);
    [0, 2, 7, 9].forEach((t, s) => expect(ms(v, s)).toEqual(ms(pr, 0).map((m) => m + t)));
    // Fa majörde Si♭ → Si♭ klarnette Do (armatüre uygun, değiştiricisiz).
    expect(labels(v, 1)[4]).toBe('Do5');
    // Akor sembolü de portenin tonuna göre: Am7 → Bm7 (klarnet), Em7 (korno).
    expect(notes(v, 1)[5].chord).toBe('Bm7');
    expect(notes(v, 2)[5].chord).toBe('Em7');
    expect(invalidBars(v)).toEqual([]);
  });

  it('gidiş-dönüş kayıpsız: her çalgıda ve her tonda, eser ortası ton değişimiyle', () => {
    for (const c of CALGILAR) {
      if (!c.transpose) continue;
      for (let f = -6; f <= 6; f++) {
        let pr = melody(f);
        pr.staves[0].calgi = c.id;
        pr = setKeyChange(pr, 1, { fifths: f > 0 ? f - 3 : f + 3, mode: 'major' });
        const v = toView(pr, viewShifts(pr, { mode: 'yazili' }));
        expect(ms(v), `${c.id} ${f}`).toEqual(ms(pr).map((m) => m + c.transpose));
        const back = fromView(v);
        expect(back.staves[0].shift).toBeUndefined();
        expect(labels(back), `${c.id} ${f}`).toEqual(labels(pr));
        expect(notes(back)[5].chord).toBe('Am7');
        // Görünümdeki olaylar yeni nesne olsa da (kopya) perdeler doğru geri çevrilir.
        const fresh = fromView(structuredClone(v));
        expect(ms(fresh), `${c.id} ${f} kopya`).toEqual(ms(pr));
      }
    }
  });

  it('yazılı perdede klavyeyle yazılan nota konser perdesinde saklanır', () => {
    const pr = createProject({ measures: 1 });
    pr.staves[0].calgi = 'alto-sax';
    const shifts = viewShifts(pr, { mode: 'yazili' });
    let view = toView(pr, shifts);
    let ed: EditorState = { ...initialEditor(view), active: true };
    // Konser Do majör → alto sax La majör: "f" Fa♯ yazar (armatür).
    for (const cmd of [{ type: 'letter', step: 'F' }, { type: 'letter', step: 'C' }] as Command[]) ({ project: view, ed } = apply(view, ed, cmd));
    expect(labels(view)).toEqual(['Fa♯4', 'Do♯4']);
    const stored = fromView(view);
    expect(labels(stored)).toEqual(['La3', 'Mi3']);
    expect(ms(stored)).toEqual(ms(view).map((m) => m - 9));
    // Ölçü panelinden seçilen ton yazılı tondur: konsere çevrilir.
    const r = apply(toView(stored, shifts), { ...ed, pos: { bar: 0, tick: 0 } }, { type: 'keyChange', key: { fifths: 4, mode: 'major' } });
    expect(keyName(r.project.measures[0].key ?? r.project.key)).toBe('Sol majör');
  });

  it('yazılı perdede düzenleme: dokunulmayan notaların konser yazımı uzak tonda da aynen kalır', () => {
    const pr = melody(5);
    pr.staves[0].calgi = 'ingiliz-kornosu';
    const shifts = viewShifts(pr, { mode: 'yazili' });
    const v = toView(pr, shifts);
    const ed: EditorState = { ...initialEditor(v), active: true, selected: true, pos: { bar: 0, tick: 0 } };
    // İlk notaya staccato (olay yeni nesne olur), dördüncü notayı yarım ton yükselt.
    const a1 = apply(v, ed, { type: 'artic', value: 'stacc' });
    const a2 = apply(a1.project, { ...ed, pos: { bar: 0, tick: 960 } }, { type: 'accidental', alter: 1 });
    const back = fromView(a2.project);
    const want = labels(pr);
    const got = labels(back);
    expect(got.filter((_, i) => i !== 3)).toEqual(want.filter((_, i) => i !== 3));
    expect(ms(back)[3]).not.toBe(ms(pr)[3]);
    expect(notes(back)[0].artic).toEqual(['stacc']);
  });

  it('bir çalgı için gösterimde oktav: notalar çalgının ses aralığına düşsün', () => {
    const pr = sampleProject();
    const sib = toView(pr, viewShifts(pr, { mode: 'calgi', calgi: 'klarnet-sib', octave: bestOctave(pr, 'klarnet-sib') }));
    expect(keyName(staffKeyAt(sib, 0, 0))).toBe('Si minör');
    expect(ms(sib)[0]).toBe(ms(pr)[0] + 2);
    // Bariton saksafonun sesi bir oktav pes: tiz ezgi bir oktav aşağı alınır, yazılı perde kâğıtta aynı bölgede kalır.
    const low = createProject({ measures: 1 });
    low.staves[0].voices[0].bars = [bar([['C6', '1']])];
    expect(bestOctave(low, 'bariton-sax')).toBe(-2);
    expect(bestOctave(low, 'flut')).toBe(0);
  });

  it('çalgı değiştirme: duyulan ya da kâğıttaki perde korunur; anahtar çalgıya göre', () => {
    const pr = createProject({ measures: 1 });
    pr.staves[0].voices[0].bars = [bar([['C5', '1']])];
    const sounding = setStaffCalgi(pr, 0, 'alto-sax');
    expect(ms(sounding)).toEqual([72]);
    expect(sounding.staves[0].calgi).toBe('alto-sax');
    const written = setStaffCalgi(pr, 0, 'alto-sax', 'written');
    expect(labels(written)).toEqual(['Mi♭4']);
    // Tek porteli eserde kâğıttaki ton yazılı tondu: konser tonu da kayar (Do majör kâğıt → Mi♭ majör konser).
    expect(keyName(written.key)).toBe('Mi♭ majör');
    expect(labels(toView(written, viewShifts(written, { mode: 'yazili' })))).toEqual(['Do5']);
    // Alto sax kâğıdından Si♭ klarnete geçerken kâğıt aynı kalsın: duyulan perde 7 yarım ton kayar.
    expect(ms(setStaffCalgi(written, 0, 'klarnet-sib', 'written'))).toEqual([70]);
    expect(setStaffCalgi(pr, 0, 'viyola').staves[0].clef).toBe('C');
    const ozel = setStaffCalgi(pr, 0, 'ozel', 'sounding', 4);
    expect(staffTranspose(ozel.staves[0])).toBe(4);
    const none = setStaffCalgi(written, 0, 'konser');
    expect(none.staves[0].calgi).toBeUndefined();
  });

  it('ses aralığı dışındaki notalar', () => {
    const pr = createProject({ measures: 1 });
    pr.staves[0].calgi = 'klarnet-sib';
    pr.staves[0].voices[0].bars = [bar([['C3', '4'], ['C5', '4'], ['C8', '4'], ['r', '4']])];
    const issues = rangeIssues(pr);
    expect(issues.map((x) => x.dir)).toEqual([-1, 1]);
    expect(issues[0].bar).toBe(0);
  });

  it('topluluk partisinde çalgı adı porte adı olur; doğrulama çalgıyı korur, görünüm alanını atar', () => {
    const pr = ensemble();
    expect(staffNames(pr)).toEqual(['Keman', 'Klarnet (Si♭)', 'Korno (Fa)', 'Alto saksafon (Mi♭)']);
    const v = toView(pr, viewShifts(pr, { mode: 'yazili' }));
    const ok = validateProject(JSON.parse(JSON.stringify(v)));
    expect(ok.staves[1].calgi).toBe('klarnet-sib');
    expect('shift' in ok.staves[1]).toBe(false);
  });

  it('“Söyle, yapsın”: porteye çalgı', () => {
    const pr = createProject({ measures: 1 });
    pr.staves[0].voices[0].bars = [bar([['C5', '1']])];
    const r = applyOps(pr, [{ op: 'calgi', staff: 1, id: 'trompet-sib', keep: 'written' }]);
    expect(r.project.staves[0].calgi).toBe('trompet-sib');
    expect(labels(r.project)).toEqual(['Si♭4']);
  });
});

describe('MusicXML ile transpoze eden çalgılar', () => {
  it('tek çalgı: yazılı perde + <transpose>; geri okununca konser perdesi ve çalgı', () => {
    const pr = melody(0);
    pr.staves[0].calgi = 'klarnet-sib';
    const xml = toMusicXml(pr);
    expect(xml).toContain('<part-name>Klarnet (Si♭)</part-name>');
    expect(xml).toContain('<transpose><diatonic>-1</diatonic><chromatic>-2</chromatic></transpose>');
    expect(xml).toContain('<fifths>2</fifths>');
    expect(xml).toMatch(/<step>D<\/step><octave>5<\/octave>/);
    const back = fromMusicXml(xml, parse).project;
    expect(keyName(back.key)).toBe('Do majör');
    expect(labels(back)).toEqual(labels(pr));
    expect(back.staves[0].calgi).toBe('klarnet-sib');
  });

  it('partisyon: her parti kendi yazılı perdesiyle yazılır, hepsi okunur ve konser perdesine döner', () => {
    const pr = ensemble();
    pr.staves[0].calgi = 'keman';
    pr.staves.push({ ...structuredClone(pr.staves[0]), id: 's-ten', name: 'Tenor', calgi: 'tenor-sax' });
    const xml = toMusicXml(pr);
    expect((xml.match(/<part id=/g) ?? []).length).toBe(5);
    expect(xml).toContain('<octave-change>-1</octave-change>');
    const r = fromMusicXml(xml, parse);
    expect(r.warnings).toEqual([]);
    const back = r.project;
    expect(back.staves.map((s) => s.calgi)).toEqual(['keman', 'klarnet-sib', 'korno', 'alto-sax', 'tenor-sax']);
    expect(staffNames(back)).toEqual(['Keman', 'Klarnet (Si♭)', 'Korno (Fa)', 'Alto saksafon (Mi♭)', 'Tenor']);
    for (let s = 0; s < 5; s++) expect(labels(back, s), `${s}`).toEqual(labels(pr, 0));
    expect(keyName(back.key)).toBe('Fa majör');
  });

  it('konser perdesinde yazılmış (transpozesiz) dosya olduğu gibi okunur', () => {
    const pr = melody(2);
    const back = fromMusicXml(toMusicXml(pr), parse).project;
    expect(labels(back)).toEqual(labels(pr));
    expect(back.staves[0].calgi).toBeUndefined();
  });
});

describe('çizim: porte başına armatür', () => {
  let tk: VerovioToolkit;
  beforeAll(async () => {
    tk = new VerovioToolkit(await createVerovioModule());
  });

  it('eserin başındaki armatür çizilir (tek belge ve satır satır)', () => {
    for (const f of [-3, -1, 2, 5]) {
      const pr = melody(f);
      tk.loadData(projectToMei(pr));
      expect((tk.renderToSVG(1).match(/class="keyAccid"/g) ?? []).length, `${f}`).toBe(Math.abs(f));
      tk.loadData(projectToMeiLines(pr, 1)[1].mei);
      expect((tk.renderToSVG(1).match(/class="keyAccid"/g) ?? []).length, `${f} satır`).toBe(Math.abs(f));
    }
  });

  it('başta ve eser ortasındaki ton değişiminde her porte kendi armatürüyle', () => {
    let pr = ensemble();
    pr = setKeyChange(pr, 1, { fifths: 2, mode: 'major' });
    const v = toView(pr, viewShifts(pr, { mode: 'yazili' }));
    const mei = projectToMei(v);
    expect(mei).toMatch(/<staffDef n="2"[^>]*keysig="1s"/);
    expect(mei).toMatch(/<staffDef n="3"[^>]*keysig="0"/);
    expect(mei).toMatch(/<staffDef n="4"[^>]*keysig="2s"/);
    // Re majöre geçiş: keman Re, klarnet Mi (4♯), korno La (3♯), alto Si (5♯).
    expect(mei).toContain('<scoreDef><staffGrp><staffDef n="1" keysig="2s"/><staffDef n="2" keysig="4s"/><staffDef n="3" keysig="3s"/><staffDef n="4" keysig="5s"/></staffGrp></scoreDef>');
    expect(tk.loadData(mei)).toBeTruthy();
    const svg = tk.renderToSVG(1);
    // Armatür işaretleri: baş (1♭ + 1♯ + 0 + 2♯) + değişim (2 + 4 + 3 + 5) = 18; doğallar ayrıca sayılmaz.
    expect((svg.match(/class="keyAccid"/g) ?? []).length).toBeGreaterThanOrEqual(18);
    // Satır satır çizimde de ikinci satır başı portelerin kendi tonunda.
    const lines = projectToMeiLines(v, 1);
    expect(lines[1].mei).toMatch(/<staffDef n="2"[^>]*keysig="4s"/);
    expect(tk.loadData(lines[1].mei)).toBeTruthy();
  });

  it('yazılı perdede ölçü içi değiştirici portenin kendi tonuna göre', () => {
    const pr = melody(0);
    pr.staves[0].calgi = 'klarnet-sib';
    const mei = projectToMei(toView(pr, viewShifts(pr, { mode: 'yazili' })));
    // Konser Fa♯ → yazılı Sol♯; konser Si♭ → yazılı Do♮ (Re majör armatürüne göre); konser Re → Mi (işaretsiz).
    expect(mei).toMatch(/pname="g" oct="5"[^>]*accid="s"/);
    expect(mei).toMatch(/pname="c" oct="5"[^>]*accid="n"/);
    expect(mei).toMatch(/pname="e" oct="5" dur="8"\/>/);
  });
});
