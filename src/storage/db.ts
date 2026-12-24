import Dexie, { type EntityTable } from 'dexie';
import { DEFAULT_FOLDER_ID } from '../model/factory';
import { newId } from '../model/id';
import type { Folder, Project, Setlist } from '../model/types';

interface MetaRow {
  key: string;
  value: unknown;
}

export class NotaDB extends Dexie {
  projects!: EntityTable<Project, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  meta!: EntityTable<MetaRow, 'key'>;
  setlists!: EntityTable<Setlist, 'id'>;

  constructor(name = 'nota-defteri') {
    super(name);
    this.version(1).stores({
      projects: '&id, folderId, updatedAt, title',
      folders: '&id, order',
      meta: '&key',
    });
    this.version(2).stores({ setlists: '&id, updatedAt' });
  }
}

export const SYSTEM_FOLDERS: Folder[] = [
  { id: DEFAULT_FOLDER_ID, name: 'Çalışmalarım', system: true, order: 0 },
  { id: 'sesten-nota', name: 'Sesten Nota', system: true, order: 1 },
  { id: 'fotograftan-nota', name: 'Fotoğraftan Nota', system: true, order: 2 },
];

/** Çöpteki eser bu kadar sonra kalıcı silinir. */
export const TRASH_DAYS = 30;
const DAY = 86_400_000;

/** Türkçe büyük/küçük harf ve şapka/nokta farkını yok sayan arama anahtarı. */
export function fold(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i');
}

/** Eserin aranabilir metni: ad, besteci, sözler, akorlar değil. */
export function searchText(p: Project): string {
  const lyrics = p.staves
    .flatMap((s) => s.voices.flatMap((v) => v.bars.flatMap((b) => b.events.map((e) => (e.kind === 'note' && e.lyric ? e.lyric : '')))))
    .map((l) => (l.endsWith('-') ? l.slice(0, -1) : `${l} `))
    .join('');
  return fold(`${p.title} ${p.composer} ${lyrics}`);
}

export class Repository {
  /** Yerel değişiklik olunca (eşitleme tetiklemek için). */
  onChange: (() => void) | null = null;

  constructor(readonly db: NotaDB) {}

  async init(now = Date.now()): Promise<void> {
    await this.db.transaction('rw', this.db.folders, this.db.projects, async () => {
      for (const f of SYSTEM_FOLDERS) if (!(await this.db.folders.get(f.id))) await this.db.folders.add({ ...f, updatedAt: 0 });
      // Süresi dolan çöpü temizle.
      // (Bulutta çöp kaydı kalır; diğer cihazlar da kendi çöplerini aynı sürede temizler.)
      await this.db.projects
        .filter((p) => !!p.deletedAt && now - p.deletedAt > TRASH_DAYS * DAY)
        .delete();
    });
  }

  private changed() {
    this.onChange?.();
  }

  /** Etkin klasörler (sistem önce, sonra kullanıcınınkiler sırayla). */
  async folders(): Promise<Folder[]> {
    return (await this.db.folders.orderBy('order').toArray()).filter((f) => !f.deletedAt);
  }

  async createFolder(name: string, now = Date.now()): Promise<Folder> {
    const clean = name.trim();
    if (!clean) throw new Error('Klasör adı boş olamaz');
    const all = await this.folders();
    if (all.some((f) => fold(f.name) === fold(clean))) throw new Error(`“${clean}” adında bir klasör zaten var`);
    const f: Folder = { id: newId('k'), name: clean, system: false, order: Math.max(10, ...all.map((x) => x.order)) + 1, updatedAt: now };
    await this.db.folders.add(f);
    this.changed();
    return f;
  }

  async renameFolder(id: string, name: string, now = Date.now()): Promise<void> {
    const f = await this.db.folders.get(id);
    if (!f || f.system) throw new Error('Bu klasör yeniden adlandırılamaz');
    const clean = name.trim();
    if (!clean) throw new Error('Klasör adı boş olamaz');
    if ((await this.folders()).some((x) => x.id !== id && fold(x.name) === fold(clean))) throw new Error(`“${clean}” adında bir klasör zaten var`);
    await this.db.folders.put({ ...f, name: clean, updatedAt: now });
    this.changed();
  }

  /** Klasörü siler; içindeki eserler kaybolmaz, "Çalışmalarım"a taşınır. Taşınan eser sayısını döndürür. */
  async deleteFolder(id: string, now = Date.now()): Promise<number> {
    const f = await this.db.folders.get(id);
    if (!f || f.system) throw new Error('Sistem klasörü silinemez');
    let moved = 0;
    await this.db.transaction('rw', this.db.folders, this.db.projects, async () => {
      const inside = await this.db.projects.where('folderId').equals(id).toArray();
      for (const p of inside) await this.db.projects.put({ ...p, folderId: DEFAULT_FOLDER_ID, updatedAt: now });
      moved = inside.filter((p) => !p.deletedAt).length;
      await this.db.folders.put({ ...f, deletedAt: now, updatedAt: now });
    });
    this.changed();
    return moved;
  }

  async saveProject(p: Project): Promise<void> {
    await this.db.transaction('rw', this.db.projects, this.db.meta, async () => {
      await this.db.projects.put(p);
      if (!p.deletedAt) await this.db.meta.put({ key: 'lastProjectId', value: p.id });
    });
    this.changed();
  }

  getProject(id: string): Promise<Project | undefined> {
    return this.db.projects.get(id);
  }

  /** Etkin eserler, en son güncellenen önce. `folderId` verilirse yalnız o klasör. */
  async listProjects(folderId?: string): Promise<Project[]> {
    const coll = folderId ? this.db.projects.where('folderId').equals(folderId) : this.db.projects.toCollection();
    return (await coll.reverse().sortBy('updatedAt')).filter((p) => !p.deletedAt);
  }

  /** Çöp kutusu: en son silinen önce. */
  async trash(): Promise<Project[]> {
    return (await this.db.projects.filter((p) => !!p.deletedAt).toArray()).sort((a, b) => b.deletedAt! - a.deletedAt!);
  }

  /** Ad, besteci ve sözlerde arar (Türkçe harf duyarsız). Tüm kelimeler geçmeli. */
  async search(query: string, folderId?: string): Promise<Project[]> {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const list = await this.listProjects(folderId);
    if (!words.length) return list;
    return list.filter((p) => {
      const t = searchText(p);
      return words.every((w) => t.includes(w));
    });
  }

  async moveProject(id: string, folderId: string, now = Date.now()): Promise<void> {
    const [p, f] = await Promise.all([this.db.projects.get(id), this.db.folders.get(folderId)]);
    if (!p) throw new Error('Eser bulunamadı');
    if (!f || f.deletedAt) throw new Error('Klasör bulunamadı');
    await this.db.projects.put({ ...p, folderId, updatedAt: now });
    this.changed();
  }

  /** Eserin kopyasını aynı klasörde oluşturur. */
  async copyProject(id: string, now = Date.now()): Promise<Project> {
    const p = await this.db.projects.get(id);
    if (!p) throw new Error('Eser bulunamadı');
    const base = p.title.replace(/ \(kopya( \d+)?\)$/, '');
    const titles = new Set((await this.listProjects()).map((x) => x.title));
    let title = `${base} (kopya)`;
    for (let i = 2; titles.has(title); i++) title = `${base} (kopya ${i})`;
    const copy: Project = { ...structuredClone(p), id: newId('p'), title, createdAt: now, updatedAt: now, deletedAt: undefined };
    delete copy.deletedAt;
    await this.db.projects.add(copy);
    this.changed();
    return copy;
  }

  /** Çöpe atar (geri alınabilir). */
  async deleteProject(id: string, now = Date.now()): Promise<void> {
    const p = await this.db.projects.get(id);
    if (!p) return;
    await this.db.projects.put({ ...p, deletedAt: now, updatedAt: now });
    const last = await this.db.meta.get('lastProjectId');
    if (last?.value === id) await this.db.meta.delete('lastProjectId');
    this.changed();
  }

  async restoreProject(id: string, now = Date.now()): Promise<void> {
    const p = await this.db.projects.get(id);
    if (!p) return;
    const r: Project = { ...p, updatedAt: now };
    delete r.deletedAt;
    const f = await this.db.folders.get(r.folderId);
    if (!f || f.deletedAt) r.folderId = DEFAULT_FOLDER_ID;
    await this.db.projects.put(r);
    this.changed();
  }

  /** Çöpteki eseri hemen kalıcı siler; buluta da silme izi gönderilir. */
  async purgeProject(id: string, now = Date.now()): Promise<void> {
    await this.db.transaction('rw', this.db.projects, this.db.meta, async () => {
      await this.db.projects.delete(id);
      const row = await this.db.meta.get('sync.purged');
      await this.db.meta.put({ key: 'sync.purged', value: { ...((row?.value as Record<string, number>) ?? {}), [id]: now } });
    });
    this.changed();
  }

  async lastProject(): Promise<Project | undefined> {
    const row = await this.db.meta.get('lastProjectId');
    const p = typeof row?.value === 'string' ? await this.getProject(row.value) : undefined;
    if (p && !p.deletedAt) return p;
    return (await this.listProjects())[0];
  }

  /** Tüm eserler, kullanıcı klasörleri ve set listeleri. */
  async exportAll(now = Date.now()): Promise<BackupFile> {
    const [folders, projects, setlists] = await Promise.all([this.db.folders.toArray(), this.db.projects.toArray(), this.db.setlists.toArray()]);
    return { format: BACKUP_FORMAT, version: 1, createdAt: now, folders: folders.filter((f) => !f.system), projects, setlists };
  }

  /**
   * Yedeği bu cihazdakilerle birleştirir; hiçbir şeyi silmez.
   * Aynı eser iki yerde varsa son değiştirilen kalır. Aynı adlı klasörler birleşir.
   */
  async importAll(data: unknown): Promise<RestoreReport> {
    const b = parseBackup(data);
    const rep: RestoreReport = { added: 0, updated: 0, kept: 0, folders: 0, setlists: 0 };
    await this.db.transaction('rw', [this.db.folders, this.db.projects, this.db.setlists], async () => {
      const local = await this.db.folders.toArray();
      const folderMap = new Map<string, string>();
      for (const f of b.folders) {
        if (f.system) continue;
        const same = local.find((x) => x.id === f.id);
        const twin = local.find((x) => x.id !== f.id && !x.deletedAt && fold(x.name) === fold(f.name));
        if (twin) {
          folderMap.set(f.id, twin.id);
          continue;
        }
        if (!same || (f.updatedAt ?? 0) > (same.updatedAt ?? 0)) {
          await this.db.folders.put({ ...f, system: false });
          if (!same) rep.folders++;
        }
      }
      const alive = new Set((await this.db.folders.toArray()).filter((f) => !f.deletedAt).map((f) => f.id));
      for (const p0 of b.projects) {
        const folderId = folderMap.get(p0.folderId) ?? p0.folderId;
        const p: Project = { ...p0, folderId: alive.has(folderId) ? folderId : DEFAULT_FOLDER_ID };
        const cur = await this.db.projects.get(p.id);
        if (!cur) {
          await this.db.projects.add(p);
          rep.added++;
        } else if (p.updatedAt > cur.updatedAt) {
          await this.db.projects.put(p);
          rep.updated++;
        } else rep.kept++;
      }
      for (const s of b.setlists) {
        const cur = await this.db.setlists.get(s.id);
        if (!cur || s.updatedAt > cur.updatedAt) {
          await this.db.setlists.put(s);
          if (!cur) rep.setlists++;
        }
      }
    });
    this.changed();
    return rep;
  }

  /** Etkin set listeleri, en son değişen önce. */
  async setlists(): Promise<Setlist[]> {
    return (await this.db.setlists.toArray()).filter((s) => !s.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  getSetlist(id: string): Promise<Setlist | undefined> {
    return this.db.setlists.get(id);
  }

  async saveSetlist(s: Setlist): Promise<void> {
    await this.db.setlists.put(s);
    this.changed();
  }

  async createSetlist(name: string, now = Date.now()): Promise<Setlist> {
    const clean = name.trim();
    if (!clean) throw new Error('Liste adı boş olamaz');
    const s: Setlist = { id: newId('s'), name: clean, items: [], createdAt: now, updatedAt: now };
    await this.saveSetlist(s);
    return s;
  }

  /** Listeyi siler (eserlere dokunmaz). Eşitleme için iz bırakır. */
  async deleteSetlist(id: string, now = Date.now()): Promise<void> {
    const s = await this.db.setlists.get(id);
    if (!s) return;
    await this.saveSetlist({ ...s, items: [], deletedAt: now, updatedAt: now });
  }

  async getMeta<T>(key: string): Promise<T | undefined> {
    return (await this.db.meta.get(key))?.value as T | undefined;
  }

  async setMeta(key: string, value: unknown): Promise<void> {
    await this.db.meta.put({ key, value });
  }
}

export const BACKUP_FORMAT = 'nota-defteri-yedek';

/** Tüm eserlerin tek dosyalık yedeği (çöptekiler dahil; sesten notanın ham verisi de içinde). */
export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: 1;
  createdAt: number;
  folders: Folder[];
  projects: Project[];
  setlists: Setlist[];
}

export interface RestoreReport {
  /** Bu cihazda olmayan, eklenen eserler. */
  added: number;
  /** Yedekteki sürümü daha yeni olduğu için güncellenen eserler. */
  updated: number;
  /** Bu cihazdaki sürüm aynı ya da daha yeni: dokunulmadı. */
  kept: number;
  folders: number;
  setlists: number;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function looksLikeProject(x: unknown): x is Project {
  return isObj(x) && typeof x.id === 'string' && Array.isArray(x.staves) && Array.isArray(x.measures) && typeof x.updatedAt === 'number' && isObj(x.meter) && isObj(x.key);
}

/** Yedek dosyasını doğrular. Tek eser JSON'u da kabul edilir. Hata iletisi Türkçedir. */
export function parseBackup(data: unknown): BackupFile {
  if (looksLikeProject(data)) return { format: BACKUP_FORMAT, version: 1, createdAt: Date.now(), folders: [], projects: [data], setlists: [] };
  if (!isObj(data) || data.format !== BACKUP_FORMAT) throw new Error('Bu dosya bir Nota Defteri yedeği değil');
  if (typeof data.version !== 'number' || data.version > 1) throw new Error('Yedek, uygulamanın daha yeni bir sürümüyle alınmış; önce uygulamayı güncelleyin');
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const bad = projects.filter((p) => !looksLikeProject(p)).length;
  if (bad) throw new Error(`Yedekte bozuk ${bad} eser var; dosya eksik ya da değiştirilmiş olabilir`);
  const folders = (Array.isArray(data.folders) ? data.folders : []).filter((f): f is Folder => isObj(f) && typeof f.id === 'string' && typeof f.name === 'string');
  const setlists = (Array.isArray(data.setlists) ? data.setlists : []).filter(
    (s): s is Setlist => isObj(s) && typeof s.id === 'string' && typeof s.name === 'string' && Array.isArray(s.items),
  );
  return { format: BACKUP_FORMAT, version: 1, createdAt: Number(data.createdAt) || 0, folders, projects: projects as Project[], setlists };
}

/** Tarayıcıdan kalıcı depolama ister (iOS'ta silinme riskini azaltır). Sonucu döndürür, hata fırlatmaz. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
