/**
 * sesnota sunucusu istemcisi: şarkıyı yükler, işi izler, bitince notaları (`notalar.json`) alır.
 *
 * Sunucu adresi ve erişim kodu yalnız bu cihazda (localStorage) saklanır; kod her istekte
 * `X-Erisim-Kodu` başlığıyla gider. Sunucu kurulumu: sesnota/BULUT.md (Depo1 deposu).
 */
import { parseStemNotes, type StemSource } from './stems';

export interface ServerConfig {
  url: string;
  code: string;
}

export interface ServerStatus {
  surum: string;
  kod_gerekli: boolean;
  kod_dogru: boolean;
  kuyruk: number;
  azami_mb?: number;
  azami_sure_sn?: number;
}

export type JobState = 'sirada' | 'calisiyor' | 'bitti' | 'hata';

export interface JobSnapshot {
  id: string;
  dosya: string;
  durum: JobState;
  ilerleme: number;
  asama: string | null;
  mesaj: string;
  asamalar: { anahtar: string; ad: string; durum: 'bekliyor' | 'calisiyor' | 'bitti' | 'atlandi' | 'hata' }[];
  uyarilar: string[];
  hata: { message: string; hint?: string | null } | null;
  dosyalar: string[];
}

/** Süren iş: sayfa kapanıp açılsa (telefon kilitlense) da sonucu alınabilsin. */
export interface PendingJob {
  id: string;
  name: string;
  url: string;
  at: number;
}

const CONFIG_KEY = 'nota-defteri:sesnota';
const PENDING_KEY = 'nota-defteri:sesnotaIs';
/** Sunucu biten işleri varsayılan olarak 6 saat saklar. */
const PENDING_TTL = 6 * 3600 * 1000;

export class ServerError extends Error {
  constructor(
    message: string,
    readonly hint?: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

export function normalizeUrl(raw: string): string {
  let u = raw.trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  // Hugging Face Space sayfasının adresi verildiyse uygulamanın kendi adresine çevir.
  const hf = /^https?:\/\/huggingface\.co\/spaces\/([^/]+)\/([^/?#]+)/i.exec(u);
  if (hf) u = `https://${`${hf[1]}-${hf[2]}`.toLowerCase().replace(/[^a-z0-9-]/g, '-')}.hf.space`;
  return u.replace(/[/?#]+$/, '');
}

/** sesnota'nın Codespaces sayfasındaki “Nota Defteri'ne bağla” bağlantısı: …/#sesnota=<adres>&kod=<kod> */
export const CONNECT_PREFIX = '#sesnota=';

/**
 * Bağlantı (ya da yalnız # kısmı) sunucu adresi ve erişim kodu taşıyorsa çözer; taşımıyorsa null.
 * Adres https olmalı (yerel deneme için http://localhost ve 127.0.0.1 de olur).
 */
export function parseConnectLink(text: string): ServerConfig | null {
  const t = text.trim();
  const i = t.indexOf(CONNECT_PREFIX);
  if (i < 0) return null;
  const params = new URLSearchParams(t.slice(i + 1));
  const url = normalizeUrl(params.get('sesnota') ?? '');
  try {
    const u = new URL(url);
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    if (!(u.protocol === 'https:' || (local && u.protocol === 'http:')) || u.username || u.password) return null;
  } catch {
    return null;
  }
  return { url, code: (params.get('kod') ?? '').trim() };
}

/** Ayarı kaydetmeye hazırlar: adres alanına bağlantının tamamı yapıştırıldıysa adresi ve kodu ondan alır. */
export function resolveServer(c: ServerConfig): ServerConfig {
  const link = parseConnectLink(c.url);
  if (link) return { url: link.url, code: link.code || c.code.trim() };
  return { url: normalizeUrl(c.url), code: c.code.trim() };
}

export function readServer(): ServerConfig {
  try {
    const c = JSON.parse(localStorage.getItem(CONFIG_KEY) ?? '{}');
    return { url: typeof c.url === 'string' ? c.url : '', code: typeof c.code === 'string' ? c.code : '' };
  } catch {
    return { url: '', code: '' };
  }
}

export function saveServer(c: ServerConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(resolveServer(c)));
  } catch {
    /* yalnız bu oturum */
  }
}

export function readPending(): PendingJob | null {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as PendingJob | null;
    return p && p.id && Date.now() - p.at < PENDING_TTL ? p : null;
  } catch {
    return null;
  }
}

export function savePending(p: PendingJob | null): void {
  try {
    if (p) localStorage.setItem(PENDING_KEY, JSON.stringify(p));
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    /* yalnız bu oturum */
  }
}

const UNREACHABLE = new ServerError(
  'Sunucuya ulaşılamadı.',
  "Adresi ve internet bağlantısını denetleyin. Ücretsiz Hugging Face sunucusu uzun süre kullanılmayınca uyur; uyanması 1–2 dakika sürer, biraz sonra yeniden deneyin.",
);

function headers(cfg: ServerConfig): Record<string, string> {
  return cfg.code ? { 'X-Erisim-Kodu': cfg.code } : {};
}

/** Sunucunun hata yanıtından Türkçe ileti (FastAPI: {"detail": {"message", "hint"}}). */
function errorFrom(status: number, body: string): ServerError {
  let detail: { message?: string; hint?: string } | string | undefined;
  try {
    detail = JSON.parse(body).detail;
  } catch {
    detail = undefined;
  }
  const msg = typeof detail === 'string' ? detail : detail?.message;
  const hint = typeof detail === 'object' ? detail?.hint : undefined;
  if (status === 401) return new ServerError(msg ?? 'Erişim kodu yanlış ya da eksik.', hint ?? 'Sunucu ayarındaki erişim kodunu denetleyin.', 401);
  if (status === 413) return new ServerError(msg ?? 'Dosya çok büyük.', hint, 413);
  if (status === 429) return new ServerError(msg ?? 'Sunucu şu an meşgul.', hint ?? 'Birkaç dakika sonra yeniden deneyin.', 429);
  if (status === 404) return new ServerError(msg ?? 'Sunucuda bulunamadı.', hint ?? 'Adres doğru mu? Sunucu yeniden başladıysa işin süresi dolmuş olabilir.', 404);
  if (status === 502 || status === 503 || status === 504)
    return new ServerError('Sunucu şu an yanıt vermiyor (uyanıyor ya da yeniden başlıyor olabilir).', '1–2 dakika sonra yeniden deneyin.', status);
  return new ServerError(msg ?? `Sunucu hatası (${status}).`, hint, status);
}

async function call<T>(cfg: ServerConfig, path: string, timeoutMs = 20000): Promise<T> {
  if (!cfg.url) throw new ServerError('Sunucu adresi girilmemiş.', 'Önce "Sunucu ayarı"na sesnota sunucusunun adresini yazın.');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(`${normalizeUrl(cfg.url)}${path}`, { headers: headers(cfg), signal: ctl.signal });
  } catch {
    throw UNREACHABLE;
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  if (!res.ok) throw errorFrom(res.status, text);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ServerError('Sunucunun yanıtı anlaşılamadı.', 'Adres bir sesnota sunucusunu mu gösteriyor?');
  }
}

/** Bağlantı denemesi: sunucu var mı, erişim kodu doğru mu. */
export async function checkServer(cfg: ServerConfig): Promise<ServerStatus> {
  const s = await call<ServerStatus & { ad?: string }>(cfg, '/api/durum');
  if (s.ad !== 'sesnota') throw new ServerError('Bu adreste bir sesnota sunucusu yok.');
  if (s.kod_gerekli && !s.kod_dogru) throw new ServerError(cfg.code ? 'Erişim kodu yanlış.' : 'Bu sunucu erişim kodu istiyor.', 'Kodu sunucuyu kuran kişiden alın.', 401);
  return s;
}

export interface UploadOptions {
  /** Demucs modeli */
  model?: 'htdemucs' | 'htdemucs_ft' | 'htdemucs_6s';
  title?: string;
}

/** Şarkıyı yükler ve işi başlatır. `onProgress`: yükleme oranı (0–1). */
export function uploadSong(cfg: ServerConfig, file: Blob, fileName: string, o: UploadOptions, onProgress: (p: number) => void): Promise<JobSnapshot> {
  return new Promise((resolve, reject) => {
    if (!cfg.url) return reject(new ServerError('Sunucu adresi girilmemiş.', 'Önce "Sunucu ayarı"na sesnota sunucusunun adresini yazın.'));
    const fd = new FormData();
    fd.append('dosya', file, fileName);
    fd.append('model', o.model ?? 'htdemucs');
    fd.append('ayirma', 'true');
    fd.append('davul', 'false');
    fd.append('akor', 'true');
    fd.append('pdf', 'false');
    if (o.title) fd.append('baslik', o.title);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${normalizeUrl(cfg.url)}/api/isler`);
    for (const [k, v] of Object.entries(headers(cfg))) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(UNREACHABLE);
    xhr.ontimeout = () => reject(UNREACHABLE);
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return reject(errorFrom(xhr.status, xhr.responseText));
      try {
        resolve(JSON.parse(xhr.responseText) as JobSnapshot);
      } catch {
        reject(new ServerError('Sunucunun yanıtı anlaşılamadı.'));
      }
    };
    xhr.send(fd);
  });
}

export function jobStatus(cfg: ServerConfig, id: string): Promise<JobSnapshot> {
  return call<JobSnapshot>(cfg, `/api/isler/${encodeURIComponent(id)}`);
}

/** İş bitene dek izler. Geçici bağlantı kopmaları (telefon kilitlendi, ağ değişti) beş denemeye dek yutulur. */
export async function waitForJob(cfg: ServerConfig, id: string, onUpdate: (j: JobSnapshot) => void, cancelled: () => boolean, intervalMs = 1500): Promise<JobSnapshot> {
  let failures = 0;
  for (;;) {
    if (cancelled()) throw new ServerError('Vazgeçildi.');
    try {
      const j = await jobStatus(cfg, id);
      failures = 0;
      onUpdate(j);
      if (j.durum === 'bitti') return j;
      if (j.durum === 'hata') throw new ServerError(j.hata?.message ?? 'Sunucuda iş başarısız oldu.', j.hata?.hint ?? undefined);
    } catch (e) {
      if (!(e instanceof ServerError) || e === UNREACHABLE || (e.status ?? 0) >= 502) {
        if (++failures > 5) throw e;
      } else throw e;
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}

/** Biten işin notaları. */
export async function jobNotes(cfg: ServerConfig, id: string): Promise<StemSource> {
  const data = await call<unknown>(cfg, `/api/isler/${encodeURIComponent(id)}/dosya/notalar`, 60000);
  return parseStemNotes(data);
}
