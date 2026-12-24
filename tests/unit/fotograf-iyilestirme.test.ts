import { describe, expect, it } from 'vitest';
import { handle, Limiter, type ModelCall, type ModelRequest } from '../../sunucu/fotograf';
import { applyRepair, findProblems, photoToProject, writtenToSounding } from '../../src/photo/convert';
import { transcribePages } from '../../src/photo/pipeline';
import type { PhotoImage, PhotoNote, PhotoScore } from '../../src/photo/schema';
import { estimateSkew } from '../../src/photo/strips';
import { barIsFull } from '../../src/model/factory';
import type { NoteEvent } from '../../src/model/types';

const n = (pitch: string | string[] | null, dur: PhotoNote['dur'], extra: Partial<PhotoNote> = {}): PhotoNote => ({
  rest: pitch === null,
  pitches: pitch === null ? [] : Array.isArray(pitch) ? pitch : [pitch],
  dur,
  dots: 0,
  tie: false,
  triplet: false,
  grace: false,
  artic: [],
  dyn: null,
  chord: null,
  lyric: null,
  ...extra,
});

type Measure = PhotoScore['measures'][0];
const M = (notes: PhotoNote[], extra: Partial<Measure> = {}): Measure => ({
  left: 'normal',
  right: 'single',
  ending: null,
  sign: null,
  jump: null,
  notes,
  lower: null,
  ...extra,
});

const score = (measures: Measure[], extra: Partial<PhotoScore> = {}): PhotoScore => ({
  pitchMode: 'written',
  title: 'Deneme',
  composer: '',
  key: { fifths: 0, mode: 'major' },
  meter: { count: 3, unit: 4 },
  tempo: null,
  clef: 'G',
  lowerClef: null,
  measures,
  uncertain: [],
  ...extra,
});

const pitchesOf = (r: ReturnType<typeof photoToProject>, staff = 0) =>
  r.project.staves[staff].voices[0].bars.map((b) => b.events.filter((e): e is NoteEvent => e.kind === 'note').map((e) => e.pitches.map((p) => `${p.step}${['bb', 'b', '', '#', '##'][p.alter + 2]}${p.octave}`).join('+')));

describe('fotoğraftan nota: yazılı perdeden duyulan perdeye (kurallar uygulamada)', () => {
  it('armatür, ölçü içinde taşınan değiştirici, natürel, oktav ayrımı, ölçü çizgisi sıfırlar', () => {
    const s = score(
      [
        M([n('F5', 'q'), n('Fn5', 'q'), n('F5', 'q')]), // Sol majör: F# → F natürel → natürel sürer
        M([n('F5', 'q'), n('F4', 'q'), n('C#5', 'q')]), // yeni ölçü: armatür geri gelir; F4 ayrı oktav
      ],
      { key: { fifths: 1, mode: 'major' } },
    );
    expect(pitchesOf(photoToProject(s))).toEqual([
      ['F#5', 'F5', 'F5'],
      ['F#5', 'F#4', 'C#5'],
    ]);
  });

  it('bemollü ton ve bağla ölçü çizgisini geçen değiştirici', () => {
    const s = score(
      [M([n('B4', 'q'), n('E4', 'q'), n('C#5', 'q', { tie: true })]), M([n('C5', 'q'), n('C5', 'q'), n('A4', 'q')])],
      { key: { fifths: -2, mode: 'major' } },
    );
    // Bağla gelen Do diyez kalır; bağsız ikinci Do armatüre (natürel) döner.
    expect(pitchesOf(photoToProject(s))).toEqual([
      ['Bb4', 'Eb4', 'C#5'],
      ['C#5', 'C5', 'A4'],
    ]);
  });

  it('akorlarda her ses ayrı uygulanır', () => {
    const out = writtenToSounding([[n(['D4', 'F4', 'A4'], 'h'), n(['D4', 'F#4', 'A4'], 'q')]], 0);
    expect(out[0][0].map((p) => p.alter)).toEqual([0, 0, 0]);
    expect(out[0][1].map((p) => p.alter)).toEqual([0, 1, 0]);
  });

  it('eski sunucu yanıtı (perdeler duyulduğu gibi, yeni alanlar yok) olduğu gibi okunur', () => {
    const legacy = {
      title: 'Eski',
      composer: '',
      key: { fifths: 1, mode: 'major' },
      meter: { count: 2, unit: 4 },
      tempo: null,
      clef: 'G',
      measures: [{ left: 'normal', right: 'single', notes: [{ rest: false, pitches: ['F5'], dur: 'h', dots: 0, tie: false, triplet: false, chord: null, lyric: null }] }],
      uncertain: [],
    };
    const r = photoToProject(legacy);
    expect(pitchesOf(r)).toEqual([['F5']]); // armatür ikinci kez uygulanmaz
  });
});

describe('fotoğraftan nota: ölçü yapısı', () => {
  it('öncül: ilk ölçünün notaları sona yazılır, son ölçü onu tamamlıyorsa hata sayılmaz', () => {
    const r = photoToProject(score([M([n('D4', 'q')]), M([n('G4', 'h'), n('B4', 'q')]), M([n('G4', 'h')], { right: 'end' })]));
    expect(r.badBars).toEqual([]);
    const first = r.project.staves[0].voices[0].bars[0];
    expect(first.events[0].kind).toBe('rest');
    expect(first.events.at(-1)!.kind).toBe('note');
    expect(barIsFull(first, r.project.meter)).toBe(true);
    expect(r.warnings.join(' ')).toMatch(/öncül/);
  });

  it('ölçü esi (birlik es, 3/4 de olsa) ölçüyü doldurur ve hata sayılmaz; süsleme notası sayılmaz', () => {
    const r = photoToProject(
      score([M([n('C5', 'q'), n('D5', 'q'), n('E5', 'q')]), M([n(null, 'w')]), M([n('G5', 'e', { grace: true }), n('F5', 'h', { dots: 1 })])]),
    );
    expect(r.badBars).toEqual([]);
    const bars = r.project.staves[0].voices[0].bars;
    expect(bars.every((b) => barIsFull(b, r.project.meter))).toBe(true);
    expect(bars[2].events).toHaveLength(1);
    expect(r.warnings.join(' ')).toMatch(/1 süsleme/);
  });

  it('işaretler: artikülasyon, dinamik, volta, segno, coda, yönlendirme', () => {
    const r = photoToProject(
      score([
        M([n('C5', 'q', { artic: ['stacc', 'acc'], dyn: 'mf' }), n('D5', 'q', { artic: ['ten'] }), n(null, 'q', { artic: ['ferm', 'stacc'] })], { sign: 'segno' }),
        M([n('E5', 'h', { dots: 1, dyn: 'cresc' })], { ending: 1, right: 'repeat-end' }),
        M([n('G5', 'h', { dots: 1, artic: ['ferm'] })], { ending: 2, jump: 'ds-coda' }),
        M([n('C5', 'h', { dots: 1 })], { sign: 'coda', right: 'end' }),
      ]),
    );
    const ev = r.project.staves[0].voices[0].bars.map((b) => b.events);
    expect(ev[0][0]).toMatchObject({ artic: ['stacc', 'acc'], dyn: 'mf' });
    expect(ev[0][1]).toMatchObject({ artic: ['ten'] });
    expect(ev[0][2]).toMatchObject({ kind: 'rest', artic: ['ferm'] }); // esde yalnız fermata
    expect(ev[1][0].dyn).toBe('cresc');
    const meta = r.project.measures;
    expect(meta[0].sign).toBe('segno');
    expect(meta[1]).toMatchObject({ ending: 1, right: 'repeat-end' });
    expect(meta[2]).toMatchObject({ ending: 2, jump: 'ds-coda' });
    expect(meta[3]).toMatchObject({ sign: 'coda', right: 'end' });
  });

  it('piyano okuması: iki porte, sol el Fa anahtarı, süresi tutmayan sol el ölçüsü adıyla raporlanır', () => {
    const r = photoToProject(
      score(
        [
          M([n('E5', 'q'), n('D5', 'q'), n('C5', 'q')], { lower: [n(['C3', 'G3'], 'h', { dots: 1 })] }),
          M([n('D5', 'h', { dots: 1 })], { lower: [n('G2', 'h')] }),
        ],
        { lowerClef: 'F' },
      ),
    );
    expect(r.project.staves).toHaveLength(2);
    expect(r.project.staves[1].clef).toBe('F');
    expect(pitchesOf(r, 1)).toEqual([['C3+G3'], ['G2']]);
    expect(r.badBars).toEqual([{ measure: 2, detail: expect.stringContaining('sol el') }]);
  });
});

describe('fotoğraftan nota: ikinci okuma', () => {
  const bad = score([M([n('C5', 'q'), n('D5', 'q'), n('E5', 'q')]), M([n('F5', 'q'), n('E5', 'e')]), M([n('C5', 'h', { dots: 1 })])], {
    uncertain: [{ measure: 2, note: 'silik' }],
  });

  it('süresi tutmayan ölçüler bulunur', () => {
    expect(findProblems(bad)).toEqual([{ measure: 2, detail: 'süreler toplamı 1.5 dörtlük, usul 3 dörtlük' }]);
  });

  it('düzelen ölçü alınır, kötüleşen alınmaz, bozuk yanıt yok sayılır', () => {
    const fixed = applyRepair(bad, { measures: [{ number: 2, measure: M([n('F5', 'q'), n('E5', 'e'), n('D5', 'e'), n('C5', 'q')]) }], uncertain: [{ measure: 2, note: 'sekizlikler düzeltildi' }] });
    expect(fixed.fixed).toEqual([2]);
    expect(findProblems(fixed.score)).toEqual([]);
    expect(fixed.score.uncertain).toEqual([{ measure: 2, note: 'sekizlikler düzeltildi' }]);
    const worse = applyRepair(bad, { measures: [{ number: 2, measure: M([n('F5', 'e')]) }, { number: 9, measure: M([]) }], uncertain: [] });
    expect(worse.fixed).toEqual([]);
    expect(worse.score.measures[1]).toEqual(bad.measures[1]);
    expect(applyRepair(bad, { measures: 'x' }).fixed).toEqual([]);
  });

  it('işlem hattı: sorunlu sayfa bir kez yeniden okunur; ikinci okuma hatası ilk sonucu bozmaz; eski sunucuda yapılmaz', async () => {
    const img: PhotoImage[] = [{ media_type: 'image/jpeg', data: 'QQ==', label: 'Sayfa 1 — tam görüntü' }];
    const calls: string[] = [];
    const deps = (repair: () => Promise<unknown>, read: unknown = bad) => ({
      prepare: async () => img,
      read: async () => (calls.push('oku'), read),
      repair: async () => (calls.push('düzelt'), repair()),
    });
    const ok = await transcribePages([new Blob()], deps(async () => ({ measures: [{ number: 2, measure: M([n('F5', 'h'), n('E5', 'q')]) }], uncertain: [] })));
    expect(ok.repaired).toBe(1);
    expect(photoToProject(ok.merged).badBars).toEqual([]);
    expect(calls).toEqual(['oku', 'düzelt']);

    const failed = await transcribePages([new Blob()], deps(async () => Promise.reject(new Error('Model şu an yoğun'))));
    expect(failed.repaired).toBe(0);
    expect(failed.notes[0]).toMatch(/İkinci okuma yapılamadı: Model şu an yoğun/);
    expect(photoToProject(failed.merged).badBars).toHaveLength(1);

    const abort = Object.assign(new Error('iptal'), { name: 'AbortError' });
    await expect(transcribePages([new Blob()], deps(async () => Promise.reject(abort)))).rejects.toThrow('iptal');

    calls.length = 0;
    const legacy = { ...bad, pitchMode: undefined };
    await transcribePages([new Blob()], deps(async () => ({}), legacy));
    expect(calls).toEqual(['oku']);

    calls.length = 0;
    const two = await transcribePages([new Blob(), new Blob()], deps(async () => ({ measures: [], uncertain: [] }), score([M([n('C5', 'h', { dots: 1 })])])));
    expect(calls).toEqual(['oku', 'oku']);
    expect(photoToProject(two.merged).project.measures).toHaveLength(2);
  });
});

describe('fotoğraftan nota: sunucuda okuma biçimi ve ikinci okuma', () => {
  const img = { media_type: 'image/jpeg', data: 'QUJDRA==', label: 'Sayfa 1 — tam görüntü' };
  const post = (body: unknown) => new Request('https://x.test/api/fotograftan-nota', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const base = score([M([n('C5', 'q')])]);

  it('okuma biçimi ve ikinci okuma isteği modele iletilir; yanıt "duzeltme" alanında döner', async () => {
    const seen: ModelRequest[] = [];
    const call: ModelCall = async (req) => {
      seen.push(req);
      return req.repair ? { kind: 'repaired', repair: { measures: [], uncertain: [] } } : { kind: 'ok', score: base };
    };
    const deps = { env: { ANTHROPIC_API_KEY: 'sk-ant-gizli' }, limiter: new Limiter(10, 100), call };
    expect((await (await handle(post({ images: [img], mode: 'piano' }), deps)).json()).sonuc.title).toBe('Deneme');
    expect(seen[0].mode).toBe('piano');
    expect(seen[0].repair).toBeUndefined();
    const r = await handle(post({ images: [img], repair: { score: base, problems: [{ measure: 1, detail: 'eksik' }] } }), deps);
    expect(await r.json()).toEqual({ duzeltme: { measures: [], uncertain: [] } });
    expect(seen[1]).toMatchObject({ mode: 'melody', repair: { problems: [{ measure: 1, detail: 'eksik' }] } });
  });

  it('geçersiz ikinci okuma isteği reddedilir', async () => {
    const deps = { env: { ANTHROPIC_API_KEY: 'k' }, limiter: new Limiter(10, 100), call: (async () => ({ kind: 'ok', score: base })) as ModelCall };
    for (const repair of [{ score: { x: 1 }, problems: [{ measure: 1 }] }, { score: base, problems: [] }, { score: base, problems: [{ measure: 5 }] }, { score: base, problems: 'x' }])
      expect((await handle(post({ images: [img], repair }), deps)).status).toBe(400);
  });
});

describe('fotoğraftan nota: eğiklik', () => {
  function page(deg: number, w = 700, h = 900) {
    const g = new Uint8ClampedArray(w * h).fill(230);
    const t = Math.tan((deg * Math.PI) / 180);
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let s = 0; s < 4; s++)
      for (let l = 0; l < 5; l++) {
        const y0 = 120 + s * 180 + l * 9;
        for (let x = 30; x < w - 30; x++) {
          const y = Math.round(y0 + (x - w / 2) * t);
          if (y >= 0 && y < h) g[y * w + x] = 25;
        }
      }
    // Nota sapları ve gürültü
    for (let k = 0; k < 400; k++) {
      const x = Math.floor(rand() * w);
      const y = Math.floor(rand() * (h - 40));
      for (let d = 0; d < 30; d++) g[(y + d) * w + x] = 40;
    }
    return g;
  }

  it('bilinen açılar bulunur (±0,3°); düz sayfa 0', () => {
    for (const deg of [3, -2.4, 0, 5.2]) expect(Math.abs(estimateSkew(page(deg), 700, 900) - deg)).toBeLessThanOrEqual(0.3);
    expect(estimateSkew(new Uint8ClampedArray(100 * 100).fill(240), 100, 100)).toBe(0);
  });
});
