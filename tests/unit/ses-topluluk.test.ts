/**
 * Çok sesli kayıttan partisyon: sentetik yaylı dörtlüsü (Keman I-II, Viyola, Viyolonsel; koral, ezgi + eşlik,
 * öncüllü sekizlikler, öncüllü 6/8; yankılı ve yankısız, iki tohum). Ölçüt: notanın perdesi ve ölçüdeki konumu birebir (tempo, ölçü başı ve öncül doğru olmalı),
 * doğru partide, oktav karışması yok.
 */
import { DOMParser } from '@xmldom/xmldom';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildEnsemble, polyphony, cleanPoly } from '../../src/audio/ensemble';
import { resampleHQ } from '../../src/audio/pitch';
import { decodeNotes, runModel, type PolyNote } from '../../src/audio/poly';
import { DEFAULT_AUDIO_SETTINGS, resolveKind, transcribe, type AudioSource } from '../../src/audio/transcribe';
import { fromMusicXml, toMusicXml } from '../../src/io/musicxml';
import { layoutOf, setLayout, staffNames } from '../../src/model/staves';
import { projectToMei } from '../../src/render/mei';
import { testModel } from './ses/model';
import { HUMAN, MELODIES, synthesize } from './ses/synth';
import { scoreEnsemble, type EnsembleScore } from './ses/topluluk-olcum';
import { ENSEMBLES, synthStrings } from './ses/yayli';

const parse = (s: string) => new DOMParser().parseFromString(s, 'application/xml') as unknown as Document;

interface Case {
  name: string;
  poly: PolyNote[];
  score: EnsembleScore;
  bpm: number;
  want: number;
}
const cases: Case[] = [];
let quartetPoly: PolyNote[] = [];

beforeAll(async () => {
  const { tf, model } = await testModel();
  for (const e of ENSEMBLES)
    for (const seed of [1, 2])
      for (const reverb of [0, 1.2]) {
        const { samples, truth } = synthStrings(e, { reverb }, seed);
        const poly = decodeNotes(await runModel(tf, model, samples));
        // Ölçü ilk girişle başlar; öncül, kullanıcının "◀ Ölçü başı" kaydırmasıyla (on altılık) yazılır.
        const downbeatShift = -Math.round((e.pickup ?? 0) * 4);
        const res = buildEnsemble(poly, { ...DEFAULT_AUDIO_SETTINGS, meter: e.meter, parts: null, kind: 'strings', downbeatShift, minNote: (Number(process.env.EN_KISA) || DEFAULT_AUDIO_SETTINGS.minNote) as 32 | 16 | 8 });
        cases.push({ name: `${e.name} t${seed} y${reverb}`, poly, score: scoreEnsemble(e, truth, res, res.unit), bpm: res.bpm, want: e.bpm });
        if (!quartetPoly.length) quartetPoly = poly;
      }
}, 300_000);

describe('yaylı dörtlüsü → partisyon', () => {
  it('tempo, ölçü başı ve öncül her kayıtta doğru (notalar kaymaz)', () => {
    for (const c of cases) {
      expect(Math.abs(c.bpm / c.want - 1), c.name).toBeLessThan(0.06);
      // Konum birebir karşılaştırıldığından ölçü başı/öncül hatası notaların çoğunu kaçırtır.
      // (Kayan bir ölçü başı ya da öncül isabeti %30'un altına düşürür.)
      expect(c.score.recall, `${c.name}: ${c.score.detail}`).toBeGreaterThan(0.62);
    }
  });

  it('ölçü ilk girişle başlar; ◀ ▶ ölçü başını on altılık adımlarla kaydırır', () => {
    const base = { ...DEFAULT_AUDIO_SETTINGS, meter: ENSEMBLES[0].meter, parts: null, kind: 'strings' as const };
    const a = buildEnsemble(quartetPoly, base);
    expect(a.downbeat).toBe(0);
    const b = buildEnsemble(quartetPoly, { ...base, downbeatShift: 3 });
    expect(b.downbeat * b.unit).toBe(360);
    expect(b.bpm).toBe(a.bpm);
    const c = buildEnsemble(quartetPoly, { ...base, downbeatShift: -1 });
    expect(c.downbeat * c.unit).toBe(1920 - 120);
  });

  it('dört parti, doğru adlar; notaların çoğu doğru yerde ve doğru partide', () => {
    const avg = (f: (s: EnsembleScore) => number) => cases.reduce((a, c) => a + f(c.score), 0) / cases.length;
    for (const c of cases) expect(c.score.parts, c.name).toBe(4);
    console.log(cases.map((c) => `${c.name}: isabet ${(c.score.recall * 100).toFixed(0)} kesinlik ${(c.score.precision * 100).toFixed(0)}${process.env.AYRINTI ? `\n   ${c.score.detail}` : ""}`).join("\n"));
    console.log(`ORTALAMA isabet ${(avg((s) => s.recall) * 100).toFixed(1)} kesinlik ${(avg((s) => s.precision) * 100).toFixed(1)} parti ${(avg((s) => s.partAcc) * 100).toFixed(1)}`);
    expect(avg((s) => s.recall)).toBeGreaterThan(0.79);
    expect(avg((s) => s.precision)).toBeGreaterThan(0.85);
    expect(avg((s) => s.partAcc)).toBeGreaterThan(0.92);
    // Viyolonselin viyolayla aynı perdeyi çaldığı 6/8 örneği bile çoğunlukla doğru partide.
    for (const c of cases) expect(c.score.partAcc, c.name).toBeGreaterThan(0.78);
  });

  it('oktav karışması yok denecek kadar az (bir nota başka oktavda yazılmaz)', () => {
    const total = cases.reduce((a, c) => a + c.score.octave, 0);
    expect(total).toBeLessThanOrEqual(14);
    for (const c of cases) expect(c.score.octave, c.name).toBeLessThanOrEqual(2);
  });

  it('eser: dört porte, adlar, anahtarlar (viyola Do anahtarı), eşit ölçü sayısı; ayar şeridiyle parti sayısı', () => {
    const src: AudioSource = { name: 'Dörtlü', duration: 14, notes: [], poly: quartetPoly, settings: { ...DEFAULT_AUDIO_SETTINGS, kind: 'strings' } };
    const { project, info } = transcribe(src);
    expect(info.mode).toBe('ensemble');
    expect(staffNames(project)).toEqual(['Keman I', 'Keman II', 'Viyola', 'Viyolonsel']);
    expect(project.staves.map((s) => s.clef)).toEqual(['G', 'G', 'C', 'F']);
    expect(layoutOf(project)).toBe('ensemble');
    expect(project.instrument).toBe('yayli');
    const n = project.measures.length;
    for (const st of project.staves) expect(st.voices[0].bars.length).toBe(n);
    // Yeniden ayar: 3 partiye indir, tek ezgiye geç
    const three = transcribe({ ...src, settings: { ...src.settings, parts: 3 } }, project).project;
    expect(three.staves.length).toBe(3);
    expect(three.id).toBe(project.id);
    const auto = transcribe({ ...src, settings: { ...src.settings, kind: 'auto' } }).info;
    expect(auto.mode).toBe('ensemble');
    expect(auto.parts).toEqual(['1. parti', '2. parti', '3. parti', '4. parti']);
  });

  it('partisyon dışa aktarımı: MusicXML her parti ayrı (adıyla, alto anahtarı), MEI adlar ve köşeli ayraç', () => {
    const { project } = transcribe({ name: 'Dörtlü', duration: 14, notes: [], poly: quartetPoly, settings: { ...DEFAULT_AUDIO_SETTINGS, kind: 'strings' } });
    const xml = toMusicXml(project);
    expect(xml.match(/<score-part id=/g)?.length).toBe(4);
    expect(xml).toContain('<part-name>Viyola</part-name>');
    expect(xml).toContain('<sign>C</sign><line>3</line>');
    expect(xml.match(/<sound tempo=/g)?.length).toBe(1);
    // İçe aktarma bütün partileri adlarıyla ve anahtarlarıyla geri okur
    const back = fromMusicXml(xml, parse);
    expect(back.project.staves.length).toBe(4);
    expect(staffNames(back.project)).toEqual(staffNames(project));
    expect(back.project.staves.map((s) => s.clef)).toEqual(project.staves.map((s) => s.clef));
    const mei = projectToMei(project);
    expect(mei).toContain('<label>Keman I</label>');
    expect(mei).toContain('symbol="bracket"');
    expect(mei).toContain('clef.shape="C" clef.line="3"');
    // Düzen değişimi: piyanoya geçince iki porte, adlar gider
    const piano = setLayout(project, 'piano');
    expect(layoutOf(piano)).toBe('piano');
    expect(staffNames(piano)).toEqual(['Sağ el', 'Sol el']);
    expect(piano.staves[1].clef).not.toBe('C'); // piyano portesinde Do anahtarı yok; Keman II Sol anahtarında kalır
  });
});

describe('tek ezgi kayıtları partisyona dönüşmez', () => {
  it('şarkı sesi: çok seslilik düşük, otomatik seçim tek ezgi', async () => {
    const { tf, model } = await testModel();
    for (const m of MELODIES.slice(0, 2)) {
      const { samples } = synthesize(m, HUMAN, 3, 16_000);
      const poly = decodeNotes(await runModel(tf, model, resampleHQ(samples, 16_000, 22_050)));
      const p = polyphony(cleanPoly(poly));
      expect(p, m.name).toBeLessThan(1.4);
      expect(resolveKind({ name: m.name, duration: 10, notes: [{ on: 0, off: 1, midi: 60, cents: 0 }], poly, settings: DEFAULT_AUDIO_SETTINGS })).toBe('melody');
    }
  }, 120_000);

  it('dörtlünün çok sesliliği eşiğin çok üstünde', () => {
    expect(polyphony(cleanPoly(quartetPoly))).toBeGreaterThan(2.5);
  });
});

describe('yeniden örnekleme', () => {
  it('geçen bandı korur, katlanacak tizi bastırır', () => {
    const sr = 44_100;
    const tone = (f: number) => Float32Array.from({ length: sr }, (_, i) => Math.sin((2 * Math.PI * f * i) / sr));
    const rms = (x: Float32Array) => Math.sqrt(x.slice(2000, -2000).reduce((a, v) => a + v * v, 0) / (x.length - 4000));
    expect(rms(resampleHQ(tone(1000), sr, 22_050))).toBeCloseTo(Math.SQRT1_2, 1);
    expect(rms(resampleHQ(tone(15_000), sr, 22_050))).toBeLessThan(0.02);
  });
});
