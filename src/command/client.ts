/** Doğal dille düzenleme istemcisi: fotoğraftan nota sunucusuyla aynı yerdeki /api/komut. */
import { readServer, type PhotoServer } from '../photo/client';
import { scoreText } from '../model/describe';
import type { Project } from '../model/types';
import { COMMAND_LIMITS, CommandResultSchema, type CommandResult } from './schema';

/** Fotoğraf sunucusu adresinden komut adresi. */
export function commandServer(s: PhotoServer = readServer()): PhotoServer {
  if (!s.url) return s;
  return { ...s, url: s.url.replace(/fotograftan-nota\/?$/, 'komut') };
}

/** Komutu gönderir; dönen işlemler şemaya göre doğrulanır (uygulama yine ayrıca denetler). */
export async function requestCommand(p: Project, command: string, signal?: AbortSignal, server = commandServer()): Promise<CommandResult> {
  if (!server.url) throw new Error('Sunucu ayarlanmamış: Fotoğraftan nota → Sunucu ayarı bölümünden adresi girin (aynı sunucu kullanılır).');
  const text = command.trim().slice(0, COMMAND_LIMITS.maxCommand);
  if (!text) throw new Error('Komut boş');
  let res: Response;
  try {
    res = await fetch(server.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(server.code ? { 'x-nota-erisim': server.code } : {}) },
      body: JSON.stringify({ score: scoreText(p, COMMAND_LIMITS.maxScore - 2_000), command: text }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new Error('Sunucuya ulaşılamadı. İnternet bağlantısını ve sunucu adresini kontrol edin.');
  }
  let body: { sonuc?: unknown; hata?: string } = {};
  try {
    body = await res.json();
  } catch {
    /* boş */
  }
  if (!res.ok) throw new Error(body.hata ?? `Sunucu hatası (${res.status})`);
  const r = CommandResultSchema.safeParse(body.sonuc);
  if (!r.success) throw new Error('Sunucunun yanıtı okunamadı');
  return r.data;
}
