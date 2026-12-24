import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createProject, DEFAULT_FOLDER_ID } from '../../src/model/factory';
import { BACKUP_FORMAT, NotaDB, parseBackup, Repository } from '../../src/storage/db';
import { MemoryRemote, SyncEngine } from '../../src/sync/engine';

let n = 0;
const fresh = async () => {
  const r = new Repository(new NotaDB(`yedek-${++n}`));
  await r.init();
  return r;
};

describe('yedekleme', () => {
  it('tüm eserler, klasörler ve set listeleri yedeklenir; başka cihazda aynen geri gelir', async () => {
    const a = await fresh();
    const f = await a.createFolder('Düğün');
    const p1 = createProject({ title: 'Halay', folderId: f.id });
    const p2 = createProject({ title: 'Sarı Gelin' });
    await a.saveProject(p1);
    await a.saveProject(p2);
    await a.deleteProject(p2.id); // çöptekiler de yedeğe girer
    const s = await a.createSetlist('Cumartesi');
    await a.saveSetlist({ ...s, items: [{ projectId: p1.id, transpose: 2 }] });
    const b = await a.exportAll();
    expect(b.format).toBe(BACKUP_FORMAT);
    expect(b.folders.map((x) => x.name)).toEqual(['Düğün']); // sistem klasörleri yedeğe girmez

    const c = await fresh();
    const rep = await c.importAll(JSON.parse(JSON.stringify(b)));
    expect(rep).toMatchObject({ added: 2, updated: 0, kept: 0, folders: 1, setlists: 1 });
    expect((await c.getProject(p1.id))?.folderId).toBe(f.id);
    expect((await c.trash()).map((x) => x.id)).toEqual([p2.id]);
    expect((await c.setlists())[0].items[0]).toEqual({ projectId: p1.id, transpose: 2 });
  });

  it('geri yükleme hiçbir şeyi silmez; aynı eserde son değiştirilen kalır', async () => {
    const a = await fresh();
    const p = createProject({ title: 'Eski ad' });
    await a.saveProject({ ...p, updatedAt: 100 });
    const yedek = await a.exportAll();
    const yeni = createProject({ title: 'Yalnız burada' });
    await a.saveProject(yeni);
    await a.saveProject({ ...p, title: 'Yeni ad', updatedAt: 200 });
    const rep = await a.importAll(yedek);
    expect(rep).toMatchObject({ added: 0, updated: 0, kept: 1 });
    expect((await a.getProject(p.id))?.title).toBe('Yeni ad');
    expect(await a.getProject(yeni.id)).toBeTruthy();
    // Tersi: yedekteki daha yeni.
    const b = await fresh();
    await b.saveProject({ ...p, title: 'Çok eski', updatedAt: 50 });
    expect(await b.importAll(yedek)).toMatchObject({ updated: 1 });
    expect((await b.getProject(p.id))?.title).toBe('Eski ad');
  });

  it('aynı adlı klasörler birleşir; klasörü olmayan eser Çalışmalarım\'a düşer', async () => {
    const a = await fresh();
    const fa = await a.createFolder('Düğün');
    const pa = createProject({ title: 'A', folderId: fa.id });
    await a.saveProject(pa);
    const pb = createProject({ title: 'B', folderId: 'k-yok' });
    const yedek = { ...(await a.exportAll()), projects: [pa, pb] };
    const c = await fresh();
    const fc = await c.createFolder('DÜĞÜN');
    await c.importAll(yedek);
    expect((await c.folders()).filter((x) => !x.system).map((x) => x.id)).toEqual([fc.id]);
    expect((await c.getProject(pa.id))?.folderId).toBe(fc.id);
    expect((await c.getProject(pb.id))?.folderId).toBe(DEFAULT_FOLDER_ID);
  });

  it('bozuk ya da yabancı dosya Türkçe hatayla reddedilir; tek eser JSON\'u kabul edilir', () => {
    expect(() => parseBackup({ foo: 1 })).toThrow(/Nota Defteri yedeği değil/);
    expect(() => parseBackup({ format: BACKUP_FORMAT, version: 9 })).toThrow(/daha yeni/);
    expect(() => parseBackup({ format: BACKUP_FORMAT, version: 1, projects: [{ id: 'x' }] })).toThrow(/bozuk 1 eser/);
    const p = createProject({ title: 'Tek' });
    expect(parseBackup(p).projects).toHaveLength(1);
  });

  it('set listeleri bulutla eşitlenir', async () => {
    const remote = new MemoryRemote();
    const a = await fresh();
    const b = await fresh();
    const s = await a.createSetlist('Kına gecesi');
    await new SyncEngine(a, remote).sync();
    await new SyncEngine(b, remote).sync();
    expect((await b.setlists()).map((x) => x.name)).toEqual(['Kına gecesi']);
    await b.deleteSetlist(s.id, Date.now() + 10);
    await new SyncEngine(b, remote).sync();
    await new SyncEngine(a, remote).sync();
    expect(await a.setlists()).toEqual([]);
  });
});
