/**
 * Şarkıdan partisyon (sesnota sunucusu): sunucu ayarı, bağlantı denemesi, yükleme, iş izleme ve
 * sonucun partisyon olarak yazılması. Sunucu, gerçek bir sesnota çıktısıyla (tests/unit/ses/sesnota-ornek.json)
 * taklit edilir; gerçek sunucuyla deneme sesnota deposundaki testlerdedir.
 */
import { expect, test, type Page, type Route } from '@playwright/test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ORNEK = readFileSync(new URL('../unit/ses/sesnota-ornek.json', import.meta.url), 'utf8');
const HOST = 'https://deneme-sesnota.hf.space';
const KOD = 'gizli-kod';
const dir = mkdtempSync(join(tmpdir(), 'nota-sunucu-'));
const songPath = join(dir, 'Şarkım.mp3');
writeFileSync(songPath, Buffer.from('ID3 sahte mp3'));

const STAGES = ['analiz:Ses analizi', 'ayirma:Parçalara ayırma', 'nota:Nota tanıma', 'davul:Davul', 'akor:Akor tanıma', 'notasyon:MIDI ve MusicXML'];
const snapshot = (durum: string, ilerleme: number, upto: number) => ({
  id: 'is123',
  dosya: 'Şarkım.mp3',
  durum,
  ilerleme,
  asama: STAGES[Math.min(upto, STAGES.length - 1)].split(':')[0],
  mesaj: durum === 'bitti' ? '' : 'Parçalar ayrılıyor',
  asamalar: STAGES.map((s, i) => {
    const [anahtar, ad] = s.split(':');
    return { anahtar, ad, durum: anahtar === 'davul' ? 'atlandi' : i < upto ? 'bitti' : i === upto ? 'calisiyor' : 'bekliyor' };
  }),
  uyarilar: [],
  hata: null,
  dosyalar: durum === 'bitti' ? ['musicxml', 'midi', 'notalar', 'ozet'] : [],
});

async function mockServer(page: Page, log: string[], host = HOST) {
  let polls = 0;
  await page.route(`${host}/**`, async (route: Route) => {
    const req = route.request();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'X-Erisim-Kodu, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: cors });
    const path = new URL(req.url()).pathname;
    const ok = req.headers()['x-erisim-kodu'] === KOD;
    log.push(`${req.method()} ${path}`);
    const json = (status: number, body: unknown) => route.fulfill({ status, headers: { ...cors, 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    if (path === '/api/durum') return json(200, { ad: 'sesnota', surum: '0.1.0', kod_gerekli: true, kod_dogru: ok, kuyruk: 0 });
    if (!ok) return json(401, { detail: { message: 'Erişim kodu yanlış ya da eksik.' } });
    if (path === '/api/isler' && req.method() === 'POST') {
      expect(req.postData()).toContain('name="ayirma"');
      return json(202, snapshot('sirada', 0, 0));
    }
    if (path === '/api/isler/is123') {
      polls++;
      return json(200, polls < 2 ? snapshot('calisiyor', 0.4, 1) : snapshot('bitti', 1, STAGES.length));
    }
    if (path === '/api/isler/is123/dosya/notalar') return json(200, ORNEK);
    return json(404, { detail: { message: 'Bulunamadı' } });
  });
}

test('şarkıdan partisyon: sunucu ayarı, bağlantı, yükleme ve partisyon (Vokal, Eşlik, Bas; akorlar)', async ({ page }) => {
  test.setTimeout(60_000);
  const log: string[] = [];
  await mockServer(page, log);
  await page.goto('./');
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  const box = dlg.getByRole('region', { name: 'Şarkıdan partisyon (sunucuda)' });

  // Adres girilmeden: ayar açılır, uyarı
  await box.getByRole('button', { name: '🎼 Şarkı seç ve ayır' }).click();
  await expect(box.getByRole('status')).toContainText('Önce sunucu adresini yazın');

  // Space sayfasının adresi de kabul edilir; yanlış kod → uyarı, doğru kod → tamam
  await box.getByLabel('Sunucu adresi').fill('huggingface.co/spaces/deneme/sesnota');
  await box.getByLabel('Erişim kodu').fill('yanlis');
  await box.getByRole('button', { name: 'Kaydet ve bağlantıyı dene' }).click();
  await expect(box.getByRole('status')).toContainText('Erişim kodu yanlış');
  await expect(box.getByLabel('Sunucu adresi')).toHaveValue(HOST);
  await box.getByLabel('Erişim kodu').fill(KOD);
  await box.getByRole('button', { name: 'Kaydet ve bağlantıyı dene' }).click();
  await expect(box.getByRole('status')).toContainText('Bağlantı tamam: sesnota 0.1.0');

  await box.getByTestId('server-file').setInputFiles(songPath);
  await expect(dlg.locator('.srv-stages')).toContainText('Parçalara ayırma');
  await expect(page.locator('.notice')).toContainText('3 parti (Vokal, Eşlik, Bas)', { timeout: 30_000 });
  await expect(page.locator('.notice')).toContainText('akor');
  expect(log).toContain('POST /api/isler');
  expect(log).toContain('GET /api/isler/is123/dosya/notalar');

  await expect(page.getByLabel('Eser adı')).toHaveValue('Şarkım');
  const score = page.getByTestId('score');
  for (const name of ['Vokal', 'Eşlik', 'Bas']) await expect(score.locator('svg').getByText(name, { exact: true }).first()).toBeVisible();
  await expect(score.locator('svg g.harm').first()).toBeVisible();
  const measures = score.locator('svg g.measure:not([id^="pad-"])');
  const staves = score.locator('svg g.measure:not([id^="pad-"]) g.staff');
  await expect.poll(async () => (await staves.count()) / (await measures.count())).toBe(3);
  await expect(page.locator('.tune .tune-label').first()).toContainText('♩=96');

  // Ayar şeridi: eşlik kapatılır (sunucuya yeniden gitmeden)
  const before = log.length;
  await page.getByLabel('Eşlik partisi').selectOption('yok');
  await expect.poll(async () => (await staves.count()) / (await measures.count())).toBe(2);
  expect(log.length).toBe(before);

  // Ayar kalıcı: pencere yeniden açılınca adres ve kod yerinde, süren iş yok
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  await dlg.getByText('Sunucu ayarı ✓').click();
  await expect(box.getByLabel('Sunucu adresi')).toHaveValue(HOST);
  await expect(box.getByLabel('Erişim kodu')).toHaveValue(KOD);
  await expect(box.getByText('Sunucuda süren iş')).toHaveCount(0);
});

test('sunucudaki iş başarısız olursa Türkçe ileti ve ipucu gösterilir', async ({ page }) => {
  await page.route(`${HOST}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'X-Erisim-Kodu, Content-Type', 'Content-Type': 'application/json' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 200, headers });
    if (path === '/api/isler') return route.fulfill({ status: 202, headers, body: JSON.stringify(snapshot('sirada', 0, 0)) });
    const failed = { ...snapshot('hata', 0.2, 1), hata: { message: 'Demucs ses dosyasını okuyamadı.', hint: 'Dosya bozuk olabilir.' } };
    return route.fulfill({ status: 200, headers, body: JSON.stringify(failed) });
  });
  await page.addInitScript(([host]) => localStorage.setItem('nota-defteri:sesnota', JSON.stringify({ url: host, code: '' })), [HOST]);
  await page.goto('./');
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await dlg.getByTestId('server-file').setInputFiles(songPath);
  await expect(dlg.getByRole('alert')).toContainText('Demucs ses dosyasını okuyamadı. Dosya bozuk olabilir.', { timeout: 20_000 });
  await expect(dlg.getByText('Sunucuda süren iş')).toHaveCount(0);
});

test('Codespaces sayfasındaki “Nota Defteri’ne bağla” bağlantısı sunucuyu onayla ayarlar', async ({ page }) => {
  const host = 'https://deneme-alani-x7k2-7860.app.github.dev';
  const link = `./#sesnota=${encodeURIComponent(host)}&kod=${encodeURIComponent(KOD)}`;
  const log: string[] = [];
  await mockServer(page, log, host);

  // Vazgeçilirse hiçbir şey kaydedilmez; bağlantı adresten silinir
  await page.goto(link);
  const offer = page.getByRole('group', { name: 'sesnota sunucusuna bağlan' });
  await expect(offer).toContainText('deneme-alani-x7k2-7860.app.github.dev');
  await expect(offer).toContainText('erişim koduyla');
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('');
  await offer.getByRole('button', { name: 'Vazgeç, bağlanma' }).click();
  await expect(offer).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('nota-defteri:sesnota'))).toBeNull();
  expect(log).toEqual([]);

  // Bağlan: ayar kaydedilir, bağlantı denenir, Sesten nota penceresi açılır
  await page.goto(link);
  await offer.getByRole('button', { name: 'Bağlan', exact: true }).click();
  await expect(page.locator('.notice')).toContainText('sesnota sunucusuna bağlanıldı ✓ (sürüm 0.1.0)');
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await expect(dlg).toBeVisible();
  const box = dlg.getByRole('region', { name: 'Şarkıdan partisyon (sunucuda)' });
  await dlg.getByText('Sunucu ayarı ✓').click();
  await expect(box.getByLabel('Sunucu adresi')).toHaveValue(host);
  await expect(box.getByLabel('Erişim kodu')).toHaveValue(KOD);
  expect(log).toContain('GET /api/durum');
});

test('adres alanına bağlantının tamamı yapıştırılınca adres ve erişim kodu dolar (ana ekrandaki uygulama için)', async ({ page }) => {
  const host = 'https://deneme-alani-x7k2-7860.app.github.dev';
  await mockServer(page, [], host);
  await page.goto('./');
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const box = page.getByRole('dialog', { name: 'Sesten nota' }).getByRole('region', { name: 'Şarkıdan partisyon (sunucuda)' });
  await box.getByLabel('Sunucu adresi').fill(`https://erenyildirim112-dev.github.io/nota-defteri/#sesnota=${encodeURIComponent(host)}&kod=${KOD}`);
  await box.getByRole('button', { name: 'Kaydet ve bağlantıyı dene' }).click();
  await expect(box.getByRole('status')).toContainText('Bağlantı tamam: sesnota 0.1.0');
  await expect(box.getByLabel('Sunucu adresi')).toHaveValue(host);
  await expect(box.getByLabel('Erişim kodu')).toHaveValue(KOD);
});
