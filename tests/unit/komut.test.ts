import { describe, expect, it } from 'vitest';
import { applyOps } from '../../src/command/apply';
import { eventsText, parseBar } from '../../src/command/notes';
import type { Op } from '../../src/command/schema';
import { keyAt, meterAt, tempoAt } from '../../src/model/changes';
import { measureSummary, scoreText } from '../../src/model/describe';
import { bar, createProject, invalidBars } from '../../src/model/factory';
import type { NoteEvent, Project } from '../../src/model/types';
import { projectFromHash, projectToLink } from '../../src/io/link';
import { validateProject } from '../../src/io/validate';
import { Limiter } from '../../sunucu/fotograf';
import { handleCommand, type CommandCall } from '../../sunucu/komut';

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
const ev = (p: Project, b: number, i: number) => p.staves[0].voices[0].bars[b].events[i] as NoteEvent;

describe('kısa nota metni', () => {
  it('yazar ve okur', () => {
    const p = tune();
    expect(eventsText(p.staves[0].voices[0].bars[0].events)).toBe('C4/4 D4/4 E4/4 F4/4');
    const b = parseBar('C#4/8. D4/16 r/4 C4+E4/2~', p.meter);
    expect(b.events).toHaveLength(4);
    expect(eventsText(b.events)).toBe('C#4/8. D4/16 r/4 C4+E4/2~');
    expect(() => parseBar('C4/4 D4/4', p.meter)).toThrow(/tutmuyor/);
    expect(() => parseBar('H4/4', p.meter)).toThrow(/Okunamayan/);
  });

  it('ekran okuyucu özeti ve modele giden anlatım', () => {
    const p = tune();
    p.staves[0].voices[0].bars[0].events[0].chord = 'C';
    expect(measureSummary(p, 0)).toBe('1. ölçü: Do4 dörtlük (akor C), Re4 dörtlük, Mi4 dörtlük, Fa4 dörtlük.');
    const t = scoreText(p);
    expect(t).toContain('m1 [4/4, Do majör, ♩=');
    expect(t).toContain('C4/4 D4/4 E4/4 F4/4 {chord C@1}');
    expect(scoreText(createProject({ measures: 400 }), 2000)).toMatch(/more measures omitted/);
  });
});

describe('işlemlerin uygulanması', () => {
  it('geçerli işlemler uygulanır, geçersizler gerekçesiyle atlanır', () => {
    const ops: Op[] = [
      { op: 'rehearsal', bar: 2, label: 'A' },
      { op: 'tempo', bar: 3, bpm: 80 },
      { op: 'key', bar: 1, fifths: -1, mode: 'major' },
      { op: 'meter', bar: 4, count: 3, unit: 4 },
      { op: 'artic', from: 1, to: 1, staff: null, artic: 'stacc' },
      { op: 'hairpin', from: 1, to: 2, staff: null, kind: 'cresc' },
      { op: 'chord', bar: 2, beat: 3, symbol: 'Am' },
      { op: 'lyrics', bar: 1, text: 'bir iki üç dört beş' },
      { op: 'notes', bar: 3, staff: null, notes: 'G4/4 A4/8 B4/8 C5/2' },
      { op: 'notes', bar: 2, staff: null, notes: 'G4/4' },
      { op: 'tempo', bar: 99, bpm: 80 },
      { op: 'transpose', semitones: 40 },
    ];
    const r = applyOps(tune(), ops);
    expect(r.applied).toBe(9);
    expect(r.skipped).toHaveLength(3);
    expect(r.skipped.join(' ')).toMatch(/tutmuyor/);
    expect(r.skipped.join(' ')).toMatch(/Ölçü 99 yok/);
    const p = r.project;
    expect(p.measures[1].rehearsal).toBe('A');
    expect(tempoAt(p, 2)).toBe(80);
    expect(keyAt(p, 0).fifths).toBe(-1);
    expect(meterAt(p, 3).count).toBe(3);
    expect(p.staves[0].voices[0].bars[0].events.every((e) => e.artic?.includes('stacc'))).toBe(true);
    expect(ev(p, 0, 0).hairpin).toBe('cresc');
    expect(ev(p, 1, 1).hairpin).toBe('stop');
    expect(ev(p, 1, 1).chord).toBe('Am');
    expect([ev(p, 0, 0).lyric, ev(p, 1, 0).lyric]).toEqual(['bir', 'beş']);
    expect(eventsText(p.staves[0].voices[0].bars[2].events)).toBe('G4/4 A4/8 B4/8 C5/2');
    expect(invalidBars(p)).toEqual([]);
  });

  it('ölçü ekleme, silme, çoğaltma', () => {
    let r = applyOps(tune(), [{ op: 'insert', after: 2, count: 2 }]);
    expect(r.project.measures).toHaveLength(6);
    expect(ev(r.project, 4, 0).pitches[0].step).toBe('B');
    r = applyOps(tune(), [{ op: 'insert', after: 0, count: 1 }]);
    expect(r.project.staves[0].voices[0].bars[0].events.every((e) => e.kind === 'rest')).toBe(true);
    expect(ev(r.project, 1, 0).pitches[0].step).toBe('C');
    r = applyOps(tune(), [{ op: 'delete', from: 2, to: 3 }, { op: 'duplicate', from: 1, to: 1 }]);
    expect(r.project.measures).toHaveLength(3);
    expect(invalidBars(r.project)).toEqual([]);
  });
});

describe('paylaşım bağlantısı', () => {
  it('eser bağlantıya yazılır ve yeni kimlikle açılır', async () => {
    const p = { ...tune(), audio: undefined };
    p.staves[0].voices[0].bars[0].events[0].chord = 'Am';
    const url = await projectToLink(p, 'https://ornek.test/nota/');
    expect(url.startsWith('https://ornek.test/nota/#e=z')).toBe(true);
    const q = (await projectFromHash(url.slice(url.indexOf('#')), () => 'yeni', 'gelen'))!;
    expect(q.id).toBe('yeni');
    expect(q.folderId).toBe('gelen');
    expect(eventsText(q.staves[0].voices[0].bars[0].events)).toBe('C4/4 D4/4 E4/4 F4/4');
    expect(ev(q, 0, 0).chord).toBe('Am');
    expect(await projectFromHash('#baska', () => 'x', 'y')).toBeNull();
    await expect(projectFromHash('#e=zbozukveri', () => 'x', 'y')).rejects.toThrow(/Bağlantı bozuk/);
  });

  it('doğrulama bozuk eseri reddeder, bilinmeyen alanları atar', () => {
    const p = tune();
    expect(() => validateProject({ ...p, measures: [] })).toThrow();
    const bad = structuredClone(p);
    bad.staves[0].voices[0].bars[1].events.pop();
    expect(() => validateProject(bad)).toThrow(/süresi tutmuyor/);
    const extra = { ...p, kotu: '<script>' } as unknown;
    expect('kotu' in validateProject(extra)).toBe(false);
  });
});

describe('komut sunucusu', () => {
  const okCall: CommandCall = async () => ({ kind: 'ok', result: { explanation: 'Tamam', ops: [{ op: 'rehearsal', bar: 1, label: 'A' }] } });
  const post = (body: unknown, extra: Record<string, string> = {}) =>
    new Request('https://x.test/api/komut', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4', ...extra }, body: JSON.stringify(body) });

  it('geçerli istek, boş ve uzun komut, oran sınırı', async () => {
    const limiter = new Limiter(2, 100);
    const env = {};
    let r = await handleCommand(post({ score: 'm1', command: 'A koy' }), { env, limiter, call: okCall });
    expect(r.status).toBe(200);
    expect((await r.json()).sonuc.ops[0].op).toBe('rehearsal');
    r = await handleCommand(post({ score: 'm1', command: '  ' }), { env, limiter: new Limiter(5, 100), call: okCall });
    expect(r.status).toBe(400);
    r = await handleCommand(post({ score: 'm1', command: 'x'.repeat(700) }), { env, limiter: new Limiter(5, 100), call: okCall });
    expect(r.status).toBe(413);
    r = await handleCommand(post({ score: 'x'.repeat(70_000), command: 'a' }), { env, limiter: new Limiter(5, 100), call: okCall });
    expect(r.status).toBe(413);
    await handleCommand(post({ score: 'm1', command: 'a' }), { env, limiter, call: okCall });
    r = await handleCommand(post({ score: 'm1', command: 'a' }), { env, limiter, call: okCall });
    expect(r.status).toBe(429);
  });

  it('erişim kodu ve anahtar yokken hata; yanıtta anahtar yok', async () => {
    const limiter = new Limiter(5, 100);
    let r = await handleCommand(post({ score: 'm1', command: 'a' }), { env: { NOTA_ERISIM_KODU: 'gizli' }, limiter, call: okCall });
    expect(r.status).toBe(401);
    r = await handleCommand(post({ score: 'm1', command: 'a' }, { 'x-nota-erisim': 'gizli' }), { env: { NOTA_ERISIM_KODU: 'gizli' }, limiter, call: okCall });
    expect(r.status).toBe(200);
    r = await handleCommand(post({ score: 'm1', command: 'a' }), { env: {}, limiter });
    expect(r.status).toBe(500);
    expect(await r.text()).not.toMatch(/sk-/);
  });
});
