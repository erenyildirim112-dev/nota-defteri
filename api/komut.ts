/**
 * Vercel sunucu fonksiyonu: POST /api/komut (doğal dille düzenleme)
 * Ortam değişkenleri: ANTHROPIC_API_KEY (zorunlu), NOTA_ERISIM_KODU, NOTA_IZINLI_KAYNAKLAR, NOTA_KOMUT_IP_SINIRI, NOTA_KOMUT_GUNLUK_SINIR.
 */
import { handleCommand } from '../sunucu/komut';
import { Limiter, type Env } from '../sunucu/fotograf';

const env = process.env as Env & { NOTA_KOMUT_IP_SINIRI?: string; NOTA_KOMUT_GUNLUK_SINIR?: string };
const limiter = new Limiter(Number(env.NOTA_KOMUT_IP_SINIRI ?? 12), Number(env.NOTA_KOMUT_GUNLUK_SINIR ?? 600));

export function POST(req: Request): Promise<Response> {
  return handleCommand(req, { env, limiter });
}

export function OPTIONS(req: Request): Promise<Response> {
  return handleCommand(req, { env, limiter });
}
