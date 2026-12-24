/**
 * Paylaşım bağlantısı: eser sıkıştırılıp adresin # kısmına yazılır (…/#e=…). # kısmı sunucuya
 * gönderilmez: eser yalnız bağlantıyı alanın cihazında açılır. Çok uzun eserlerde MusicXML önerilir.
 */
import type { Project } from '../model/types';
import { validateProject } from './validate';

export const LINK_PREFIX = '#e=';
/** WhatsApp ve tarayıcılarda sorunsuz kalan üst sınır (karakter). */
export const MAX_LINK = 60_000;

const b64url = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/** Paylaşıma girmeyen alanlar: ses/fotoğraf ham verisi, kişisel kalem işaretleri, çöp bilgisi. */
function shareable(p: Project): Project {
  const r = { ...p };
  delete r.audio;
  delete r.photo;
  delete r.annotations;
  delete r.deletedAt;
  return r;
}

export async function projectToLink(p: Project, base = location.href): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(shareable(p)));
  const packed = typeof CompressionStream !== 'undefined' ? `z${b64url(await pipe(json, new CompressionStream('deflate-raw')))}` : `j${b64url(json)}`;
  const url = `${base.split('#')[0]}${LINK_PREFIX}${packed}`;
  if (url.length > MAX_LINK) throw new Error('Eser bağlantıya sığmayacak kadar uzun: MusicXML ya da PDF gönderin');
  return url;
}

/** Bağlantıdaki eseri açar (yeni kimlikle; alanın eserlerine dokunmaz). # yoksa null. */
export async function projectFromHash(hash: string, newId: () => string, folderId: string): Promise<Project | null> {
  if (!hash.startsWith(LINK_PREFIX)) return null;
  const packed = hash.slice(LINK_PREFIX.length);
  if (packed.length > MAX_LINK) throw new Error('Bağlantı çok uzun');
  let json: string;
  try {
    const bytes = fromB64url(packed.slice(1));
    if (packed[0] === 'z') {
      if (typeof DecompressionStream === 'undefined') throw new Error('Bu tarayıcı sıkıştırılmış bağlantıyı açamıyor; güncelleyin');
      json = new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw')));
    } else json = new TextDecoder().decode(bytes);
    if (json.length > 5_000_000) throw new Error('Bağlantı çok büyük');
  } catch (e) {
    throw new Error(`Bağlantı bozuk: ${(e as Error).message}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Bağlantı bozuk');
  }
  const p = validateProject(data);
  const now = Date.now();
  return { ...p, id: newId(), folderId, createdAt: now, updatedAt: now };
}
