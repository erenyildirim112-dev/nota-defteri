/**
 * Fotoğraftan nota — sunucu fonksiyonu (Web standardı Request → Response; Vercel uyarlaması: api/fotograftan-nota.ts).
 *
 * Güvenlik:
 *  - Claude API anahtarı yalnız sunucu ortamında (ANTHROPIC_API_KEY); istemciye hiçbir yanıtta dönmez.
 *  - İstek başına boyut sınırı (görüntü sayısı, görüntü ve toplam boyut), IP başına oran sınırı, günlük toplam sınır.
 *  - İsteğe bağlı erişim kodu (NOTA_ERISIM_KODU) ve izinli kaynaklar (NOTA_IZINLI_KAYNAKLAR, virgülle).
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { PHOTO_LIMITS, RepairSchema, ScoreSchema, type PhotoImage, type PhotoMode, type PhotoRepair, type PhotoScore, type RepairProblem } from '../src/photo/schema';

export const MODEL = 'claude-opus-5-5';

export interface Env {
  ANTHROPIC_API_KEY?: string;
  NOTA_ERISIM_KODU?: string;
  NOTA_IZINLI_KAYNAKLAR?: string;
  /** IP başına 10 dakikada en fazla istek (varsayılan 6) */
  NOTA_IP_SINIRI?: string;
  /** Sunucu örneği başına günlük en fazla istek (varsayılan 300) */
  NOTA_GUNLUK_SINIR?: string;
}

export interface ModelRequest {
  images: PhotoImage[];
  mode: PhotoMode;
  /** İkinci okuma: ilk sonuç ve süresi tutmayan ölçüler */
  repair?: { score: PhotoScore; problems: RepairProblem[] };
}

export type ModelCall = (req: ModelRequest, signal?: AbortSignal) => Promise<ModelResult>;

export type ModelResult =
  | { kind: 'ok'; score: PhotoScore }
  | { kind: 'repaired'; repair: PhotoRepair }
  | { kind: 'refused'; detail?: string }
  | { kind: 'too-long' }
  | { kind: 'unparsed' };

const SYSTEM = `You transcribe photographed sheet music into a strict JSON structure for a music notation app used by a Turkish orchestra musician.

How to read:
- Work system by system, measure by measure, in reading order. The first image of a page is the whole page; the following images are high-resolution horizontal strips of the same page, top to bottom. Use the strips for detail and the whole page for order and context. Never duplicate a measure that appears in two images.
- PITCHES ARE WRITTEN, NOT SOUNDING. For each notehead give its letter and octave from its staff position under the current clef (treble: bottom line E4, top line F5; bass: bottom line G2, top line A3; C4 = middle C), plus ONLY an accidental printed directly in front of that notehead ("#", "b", "n" for natural, "##", "bb"). Do NOT apply the key signature, accidentals carried from earlier in the measure, or ties: the app applies those rules itself. Example: in G major, an F on the top line with no printed sign is "F5", not "F#5".
- Key signature: count the sharps/flats at the start of the staff (fifths). Mode: minor if the music clearly centres on the relative minor (e.g. raised leading tone, final note), else major.
- Durations: w h q e s t (whole … 32nd) with dots. Triplet members get triplet=true (each with its written duration). Ties: tie=true on the first note of a tied pair (same pitch). A slur between different pitches is NOT a tie.
- Small grace notes (acciaccatura/appoggiatura) get grace=true; they do not count toward the measure.
- A multi-measure rest of N bars becomes N measures, each with one whole-bar rest ("w").
- Articulations: staccato dot → stacc, tenuto line → ten, accent > → acc, marcato ^ → marc, fermata → ferm. Dynamics (pp…ff, sfz, fp, cresc., dim., hairpins) go on the note they start under.
- Chord symbols printed above the staff go on the note (or rest) they are aligned with. Lyrics: first verse only, one syllable per note; a syllable followed by a hyphen ends with "-".
- Barlines: right = single, double, end (final), repeat-end; left = repeat-start where a repeat begins. Volta brackets "1." / "2." → ending 1 / 2 on every measure under the bracket. Segno / coda signs → sign. Fine, D.C., D.S., "al Fine", "al Coda", "To Coda" → jump on the measure they are written at.
- Before writing each measure, check that its durations add up to the time signature (triplets count 2/3, grace notes 0). A pickup (anacrusis) first measure may be shorter, and then the last measure is usually short too. If a measure does not add up, look again at dots, beams (number of beams = e/s/t) and flags. Never invent notes to fill a measure: transcribe what is printed and list doubtful places in "uncertain" (Turkish, short).
- Title and composer: from the printed header if present, otherwise empty strings.`;

const MODE_TEXT: Record<PhotoMode, string> = {
  melody: 'Transcribe only the main melody: the TOP staff of each system. Set "lower" to null on every measure and "lowerClef" to null.',
  piano:
    'This is piano (grand staff) music: transcribe BOTH staves. "notes" = upper staff (right hand), "lower" = lower staff (left hand) for every measure, "lowerClef" = clef of the lower staff. If a staff has two voices, transcribe the upper voice of the upper staff and the lowest voice of the lower staff; write simultaneous notes on one stem as a chord.',
};

function repairText(r: NonNullable<ModelRequest['repair']>): string {
  const list = r.problems.map((p) => `- measure ${p.measure}: ${p.detail}`).join('\n');
  return `A first reading of these images produced the JSON below. These measures do not add up to the time signature:\n${list}\n\nLook at each of these measures again very carefully in the images (dots, beams, flags, triplet marks, rests, grace notes, ties) and give the corrected measures with their 1-based measure numbers. Use the neighbouring measures to locate them. Pitches stay WRITTEN (same rules as before). If a measure really is printed that way, return it unchanged and explain in "uncertain" (Turkish).\n\nFirst reading:\n${JSON.stringify(r.score)}`;
}

/** Gerçek model çağrısı: yapılandırılmış çıktı, akışla (uzun yanıtta zaman aşımı olmasın), reddetmede sunucu tarafı yedek model. */
export function anthropicCall(apiKey: string): ModelCall {
  const client = new Anthropic({ apiKey });
  return async ({ images, mode, repair }, signal) => {
    const content: Anthropic.Beta.BetaContentBlockParam[] = [];
    for (const img of images) {
      content.push({ type: 'text', text: img.label });
      content.push({ type: 'image', source: { type: 'base64', media_type: img.media_type, data: img.data } });
    }
    content.push({ type: 'text', text: MODE_TEXT[mode] });
    content.push({ type: 'text', text: repair ? repairText(repair) : 'Transcribe the music into the JSON structure.' });
    const params = {
      model: MODEL,
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default' as const,
      system: SYSTEM,
      messages: [{ role: 'user' as const, content }],
    };
    if (repair) {
      const stream = client.beta.messages.stream({ ...params, output_config: { effort: 'high', format: betaZodOutputFormat(RepairSchema) } }, { signal });
      const msg = await stream.finalMessage();
      if (msg.stop_reason === 'refusal') return { kind: 'refused', detail: msg.stop_details?.explanation ?? undefined };
      if (msg.stop_reason === 'max_tokens') return { kind: 'too-long' };
      return msg.parsed_output ? { kind: 'repaired', repair: msg.parsed_output } : { kind: 'unparsed' };
    }
    const stream = client.beta.messages.stream({ ...params, output_config: { effort: 'high', format: betaZodOutputFormat(ScoreSchema) } }, { signal });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') return { kind: 'refused', detail: msg.stop_details?.explanation ?? undefined };
    if (msg.stop_reason === 'max_tokens') return { kind: 'too-long' };
    return msg.parsed_output ? { kind: 'ok', score: msg.parsed_output } : { kind: 'unparsed' };
  };
}

/** Bellek içi sınırlayıcı (sunucu örneği başına; birden çok örnekte yaklaşık). */
export class Limiter {
  private hits = new Map<string, number[]>();
  private day = '';
  private dayCount = 0;

  constructor(
    private perIp: number,
    private perDay: number,
    private windowMs = 10 * 60_000,
  ) {}

  take(ip: string, now = Date.now()): 'ok' | 'ip' | 'day' {
    const d = new Date(now).toISOString().slice(0, 10);
    if (d !== this.day) {
      this.day = d;
      this.dayCount = 0;
    }
    if (this.dayCount >= this.perDay) return 'day';
    const list = (this.hits.get(ip) ?? []).filter((t) => now - t < this.windowMs);
    if (list.length >= this.perIp) {
      this.hits.set(ip, list);
      return 'ip';
    }
    list.push(now);
    this.hits.set(ip, list);
    this.dayCount++;
    if (this.hits.size > 10_000) this.hits.clear();
    return 'ok';
  }
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface Deps {
  env: Env;
  limiter: Limiter;
  call?: ModelCall;
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const { env } = deps;
  const origin = req.headers.get('origin') ?? '';
  const allowed = (env.NOTA_IZINLI_KAYNAKLAR ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const originOk = !allowed.length || allowed.includes(origin);
  const cors: Record<string, string> = {
    'Access-Control-Allow-Origin': allowed.length ? (originOk ? origin : allowed[0]) : '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, x-nota-erisim',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const fail = (status: number, hata: string) => reply(status, { hata });

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return fail(405, 'Yalnız POST');
  if (!originOk) return fail(403, 'Bu adresten istek kabul edilmiyor');
  if (env.NOTA_ERISIM_KODU && !safeEqual(req.headers.get('x-nota-erisim') ?? '', env.NOTA_ERISIM_KODU)) return fail(401, 'Erişim kodu yanlış');
  if (!env.ANTHROPIC_API_KEY && !deps.call) return fail(500, 'Sunucuda Claude API anahtarı tanımlı değil');

  const MAX_BODY = PHOTO_LIMITS.maxTotalChars + PHOTO_LIMITS.maxRepairChars + 100_000;
  const len = Number(req.headers.get('content-length') ?? 0);
  if (len > MAX_BODY) return fail(413, 'İstek çok büyük: daha az ya da daha küçük fotoğraf gönderin');

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'bilinmiyor';
  const lim = deps.limiter.take(ip);
  if (lim === 'ip') return fail(429, 'Çok sık istek: birkaç dakika sonra yeniden deneyin');
  if (lim === 'day') return fail(429, 'Günlük sınır doldu: yarın yeniden deneyin');

  let body: { images?: unknown; mode?: unknown; repair?: unknown };
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return fail(413, 'İstek çok büyük');
    body = JSON.parse(text);
  } catch {
    return fail(400, 'Geçersiz istek');
  }
  const images = body.images;
  if (!Array.isArray(images) || !images.length) return fail(400, 'Fotoğraf yok');
  if (images.length > PHOTO_LIMITS.maxImages) return fail(413, `En fazla ${PHOTO_LIMITS.maxImages} görüntü`);
  let total = 0;
  const clean: PhotoImage[] = [];
  for (const im of images as Record<string, unknown>[]) {
    const data = typeof im?.data === 'string' ? im.data : '';
    const type = String(im?.media_type ?? '');
    if (!TYPES.has(type) || !data || !BASE64.test(data.slice(0, 1000))) return fail(400, 'Geçersiz görüntü');
    if (data.length > PHOTO_LIMITS.maxImageChars) return fail(413, 'Görüntülerden biri çok büyük');
    total += data.length;
    clean.push({ media_type: type as PhotoImage['media_type'], data, label: String(im.label ?? '').slice(0, 80) });
  }
  if (total > PHOTO_LIMITS.maxTotalChars) return fail(413, 'Fotoğrafların toplamı çok büyük');
  const mode: PhotoMode = body.mode === 'piano' ? 'piano' : 'melody';

  // İkinci okuma: ilk sonuç şemaya uymalı, sorun listesi kısa ve düz olmalı.
  let repair: ModelRequest['repair'];
  if (body.repair !== undefined) {
    const r = body.repair as { score?: unknown; problems?: unknown };
    const sc = ScoreSchema.safeParse(r?.score);
    if (!sc.success || JSON.stringify(r.score).length > PHOTO_LIMITS.maxRepairChars) return fail(400, 'Geçersiz ikinci okuma isteği');
    if (!Array.isArray(r.problems) || !r.problems.length || r.problems.length > 60) return fail(400, 'Geçersiz ikinci okuma isteği');
    const problems: RepairProblem[] = [];
    for (const p of r.problems as Record<string, unknown>[]) {
      const m = Number(p?.measure);
      if (!Number.isInteger(m) || m < 1 || m > sc.data.measures.length) return fail(400, 'Geçersiz ikinci okuma isteği');
      problems.push({ measure: m, detail: String(p.detail ?? '').slice(0, 200) });
    }
    repair = { score: sc.data, problems };
  }

  const call = deps.call ?? anthropicCall(env.ANTHROPIC_API_KEY!);
  try {
    const r = await call({ images: clean, mode, repair }, req.signal);
    if (r.kind === 'ok') return reply(200, { sonuc: r.score });
    if (r.kind === 'repaired') return reply(200, { duzeltme: r.repair });
    if (r.kind === 'refused') return fail(422, 'Görüntü işlenemedi (model isteği reddetti). Başka bir fotoğraf deneyin.');
    if (r.kind === 'too-long') return fail(422, 'Sayfa tek seferde çözülemeyecek kadar kalabalık: sayfanın yarısını ayrı fotoğraf olarak deneyin.');
    return fail(502, 'Model yanıtı okunamadı, yeniden deneyin');
  } catch (e) {
    // Ayrıntı günlüğe; istemciye anahtar ya da iç bilgi dönmez.
    console.error('fotograftan-nota', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'Model şu an yoğun, biraz sonra deneyin');
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return fail(500, 'Sunucunun Claude API anahtarı geçersiz');
    if (e instanceof Anthropic.APIConnectionError) return fail(504, "Claude API'ye ulaşılamadı");
    return fail(502, 'Beklenmeyen hata, yeniden deneyin');
  }
}
