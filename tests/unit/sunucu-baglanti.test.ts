/**
 * sesnota sunucusunun adresi: elle yazılan adresler ve Codespaces sayfasındaki “Nota Defteri'ne bağla”
 * bağlantısı (…/#sesnota=<adres>&kod=<kod>). Bağlantı biçimi sesnota/bulut/codespaces/ortak.sh'deki
 * bilgi_hazir ile aynıdır.
 */
import { describe, expect, it } from 'vitest';
import { normalizeUrl, parseConnectLink, resolveServer } from '../../src/audio/sesnota';

// ortak.sh'nin ürettiği bağlantının birebir örneği (Python urllib.parse.quote, safe='')
const CODESPACES_LINK =
  'https://erenyildirim112-dev.github.io/nota-defteri/#sesnota=https%3A%2F%2Fdeneme-alani-x7k2-7860.app.github.dev&kod=smcc-7w8f-qsd9';

describe('sunucu adresi', () => {
  it('elle yazılanı düzeltir', () => {
    expect(normalizeUrl('  deneme-alani-7860.app.github.dev/ ')).toBe('https://deneme-alani-7860.app.github.dev');
    expect(normalizeUrl('https://huggingface.co/spaces/Sesnota/sesnota')).toBe('https://sesnota-sesnota.hf.space');
    expect(normalizeUrl('')).toBe('');
  });

  it('Codespaces bağlantısından adres ve kodu çıkarır', () => {
    expect(parseConnectLink(CODESPACES_LINK)).toEqual({ url: 'https://deneme-alani-x7k2-7860.app.github.dev', code: 'smcc-7w8f-qsd9' });
    // Yalnız # kısmı (adres çubuğundan) ve kodsuz bağlantı
    expect(parseConnectLink('#sesnota=https%3A%2F%2Fa-7860.app.github.dev')).toEqual({ url: 'https://a-7860.app.github.dev', code: '' });
    // Yerel deneme
    expect(parseConnectLink('#sesnota=http%3A%2F%2F127.0.0.1%3A7860&kod=x')?.url).toBe('http://127.0.0.1:7860');
  });

  it('bozuk ya da güvensiz bağlantıyı reddeder', () => {
    expect(parseConnectLink('https://ornek.org/#e=abc')).toBeNull();
    expect(parseConnectLink('#sesnota=')).toBeNull();
    expect(parseConnectLink('#sesnota=http%3A%2F%2Fkotu.example')).toBeNull(); // https değil
    expect(parseConnectLink('#sesnota=javascript%3Aalert(1)')).toBeNull();
    expect(parseConnectLink('#sesnota=https%3A%2F%2Fu%3Ap%40kotu.example')).toBeNull(); // kullanıcı adı/parola
  });

  it('adres alanına bağlantının tamamı yapıştırılırsa adres ve kod dolar; yoksa yazılan kod kalır', () => {
    expect(resolveServer({ url: CODESPACES_LINK, code: 'eski' })).toEqual({ url: 'https://deneme-alani-x7k2-7860.app.github.dev', code: 'smcc-7w8f-qsd9' });
    expect(resolveServer({ url: '#sesnota=https%3A%2F%2Fa.app.github.dev', code: ' yazilan ' })).toEqual({ url: 'https://a.app.github.dev', code: 'yazilan' });
    expect(resolveServer({ url: 'a.hf.space', code: ' k ' })).toEqual({ url: 'https://a.hf.space', code: 'k' });
  });
});
