/**
 * Doğal dille düzenleme — sunucu fonksiyonu (Web standardı Request → Response; Vercel uyarlaması: api/komut.ts).
 * İstemci kısa nota anlatımı ve Türkçe komut gönderir; model yapılandırılmış işlem listesi döndürür,
 * istemci bunları doğrulayıp kendisi uygular.
 *
 * Güvenlik:
 *  - Claude API anahtarı yalnız sunucu ortamında (ANTHROPIC_API_KEY); istemciye hiçbir yanıtta dönmez.
 *  - İstek başına boyut sınırı (komut ve nota anlatımı), IP başına oran sınırı, günlük toplam sınır.
 *  - İsteğe bağlı erişim kodu (NOTA_ERISIM_KODU) ve izinli kaynaklar (NOTA_IZINLI_KAYNAKLAR, virgülle).
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { COMMAND_LIMITS, CommandResultSchema, type CommandResult } from '../src/command/schema';
import { Limiter, MODEL, type Env } from './fotograf';

export type CommandCall = (req: { score: string; command: string }, signal?: AbortSignal) => Promise<CommandOutcome>;
export type CommandOutcome = { kind: 'ok'; result: CommandResult } | { kind: 'refused' } | { kind: 'too-long' } | { kind: 'unparsed' };

const SYSTEM = `You edit sheet music for a Turkish orchestra and event musician. The user writes a command in Turkish (sometimes English); you return a short Turkish explanation and a list of edit operations in the given JSON structure. The app validates and applies the operations itself.

Score format you receive: a header, then one line per measure: "m<number> [meter, key, tempo] (measure marks) <events>". Events use a compact text: pitch/duration with dots, "~" = tied to the next note, "r" = rest, "+" joins chord tones, "t3" = triplet member. Example: "C4/4 D#4/8. r/16 C4+E4/2~". Octave 4 contains middle C. Pitches are concert (sounding) pitch. Annotations in {…} give chord symbols, dynamics and lyrics with the 1-based event index after "@". With several staves, "s1:", "s2:" separate them.

Rules:
- Measure numbers and beats are 1-based. A beat is the meter's denominator (quarter in 4/4, eighth in 6/8). Staff null means the first staff.
- Do only what the command asks. Prefer the fewest operations. Never invent music the user did not ask for.
- "notes" replaces one measure: its durations must exactly fill the measure's meter. Use it for writing or changing notes, and keep existing notes you were not asked to change.
- For transposition to a named key, compute the semitone distance (choose the smaller of up/down unless the user says otherwise).
- Instruments: "calgi" sets a staff's instrument. Transposing instruments (Si♭ klarnet/trompet, Mi♭ alto sax, Fa korno…) are shown in written pitch by the app, but pitches stay concert; use keep "sounding" unless the user says the notes were typed from that instrument's part (then "written"). "Si♭ trompet için yaz / klarnete göre göster" is a view setting, not an edit: if that is all the user asks, return no operations and say it is under Eser ayarları → Perde gösterimi.
- Turkish note names: Do=C, Re=D, Mi=E, Fa=F, Sol=G, La=A, Si=B; diyez=#, bemol=b. "Röpriz" = repeat barlines, "dolap/volta" = ending 1/2, "D.C./D.S./Fine/Coda" = jump/sign marks. Durations: birlik 1, ikilik 2, dörtlük 4, sekizlik 8, on altılık 16, otuz ikilik 32; "noktalı" = dot.
- If the command cannot be done with these operations or is unclear, return no operations and explain briefly in Turkish what is possible.
- The explanation is one or two short Turkish sentences.`;

/** Gerçek model çağrısı: yapılandırılmış çıktı, akışla; reddetmede sunucu tarafı yedek model. */
export function anthropicCommand(apiKey: string): CommandCall {
  const client = new Anthropic({ apiKey });
  return async ({ score, command }, signal) => {
    const stream = client.beta.messages.stream(
      {
        model: MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: SYSTEM,
        output_config: { effort: 'medium', format: betaZodOutputFormat(CommandResultSchema) },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: `<score>\n${score}\n</score>` },
              { type: 'text', text: `<command>${command}</command>` },
            ],
          },
        ],
      },
      { signal },
    );
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') return { kind: 'refused' };
    if (msg.stop_reason === 'max_tokens') return { kind: 'too-long' };
    return msg.parsed_output ? { kind: 'ok', result: msg.parsed_output } : { kind: 'unparsed' };
  };
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export interface CommandDeps {
  env: Env;
  limiter: Limiter;
  call?: CommandCall;
}

export async function handleCommand(req: Request, deps: CommandDeps): Promise<Response> {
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

  const MAX_BODY = COMMAND_LIMITS.maxScore + COMMAND_LIMITS.maxCommand * 4 + 2_000;
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return fail(413, 'Eser çok uzun: komutu daha kısa bir bölümde deneyin');

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'bilinmiyor';
  const lim = deps.limiter.take(ip);
  if (lim === 'ip') return fail(429, 'Çok sık istek: birkaç dakika sonra yeniden deneyin');
  if (lim === 'day') return fail(429, 'Günlük sınır doldu: yarın yeniden deneyin');

  let body: { score?: unknown; command?: unknown };
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return fail(413, 'İstek çok büyük');
    body = JSON.parse(text);
  } catch {
    return fail(400, 'Geçersiz istek');
  }
  const command = typeof body.command === 'string' ? body.command.trim() : '';
  const score = typeof body.score === 'string' ? body.score : '';
  if (!command) return fail(400, 'Komut boş');
  if (command.length > COMMAND_LIMITS.maxCommand) return fail(413, `Komut en fazla ${COMMAND_LIMITS.maxCommand} karakter olabilir`);
  if (!score || score.length > COMMAND_LIMITS.maxScore) return fail(413, 'Eser anlatımı boş ya da çok uzun');

  const call = deps.call ?? anthropicCommand(env.ANTHROPIC_API_KEY!);
  try {
    const r = await call({ score, command }, req.signal);
    if (r.kind === 'ok') {
      // Model çıktısı yine de şemaya göre denetlenir ve kısaltılır.
      const checked = CommandResultSchema.safeParse(r.result);
      if (!checked.success) return fail(502, 'Model yanıtı okunamadı, yeniden deneyin');
      return reply(200, { sonuc: { explanation: checked.data.explanation.slice(0, 400), ops: checked.data.ops.slice(0, COMMAND_LIMITS.maxOps) } });
    }
    if (r.kind === 'refused') return fail(422, 'Komut işlenemedi (model isteği reddetti).');
    if (r.kind === 'too-long') return fail(422, 'Komut tek seferde yapılamayacak kadar büyük: daha küçük parçalara bölün.');
    return fail(502, 'Model yanıtı okunamadı, yeniden deneyin');
  } catch (e) {
    console.error('komut', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'Model şu an yoğun, biraz sonra deneyin');
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return fail(500, 'Sunucunun Claude API anahtarı geçersiz');
    if (e instanceof Anthropic.APIConnectionError) return fail(504, "Claude API'ye ulaşılamadı");
    return fail(502, 'Beklenmeyen hata, yeniden deneyin');
  }
}
