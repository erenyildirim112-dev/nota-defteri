import { expect, test, type Page } from '@playwright/test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HUMAN, MELODIES, synthesize } from '../unit/ses/synth';
import { ENSEMBLES, synthStrings } from '../unit/ses/yayli';

function wav(samples: Float32Array, sr: number): Buffer {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + samples.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(samples[i] * 20000))), 44 + i * 2);
  return b;
}

// 44.1 kHz'te sentezle (gerçek dosyalar gibi; uygulama 16 kHz'e indirir).
const { samples } = synthesize(MELODIES[0], HUMAN, 3, 44_100);
const dir = mkdtempSync(join(tmpdir(), 'nota-ses-'));
const wavPath = join(dir, 'Türkü denemesi.wav');
writeFileSync(wavPath, wav(samples, 44_100));
// Yaylı dörtlüsü (Keman I-II, Viyola, Viyolonsel), 44.1 kHz.
// Röprizli ezgi: A A B (her bölüm 4 ölçü)
const A: [number, number][] = [[60, 1], [62, 1], [64, 1], [65, 1], [67, 2], [65, 1], [64, 1], [62, 1], [64, 1], [62, 1], [60, 1], [59, 2], [55, 2]];
const B: [number, number][] = [[64, 1], [65, 1], [67, 2], [69, 1], [67, 1], [65, 2], [64, 1], [62, 1], [60, 1], [59, 1], [60, 4]];
const repeatPath = join(dir, 'Röprizli ezgi.wav');
writeFileSync(
  repeatPath,
  wav(synthesize({ name: 'röprizli', bpm: 100, meter: { count: 4, unit: 4, groups: [1, 1, 1, 1] }, notes: [...A, ...A, ...B] }, HUMAN, 2, 44_100).samples, 44_100),
);
const quartetPath = join(dir, 'Dörtlü provası.wav');
writeFileSync(quartetPath, wav(synthStrings(ENSEMBLES[1], { reverb: 1.2 }, 1, 44_100).samples, 44_100));

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wavPath}`] },
  permissions: ['microphone'],
});

async function ready(page: Page) {
  await page.goto('./');
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
}

test('ses dosyasından nota: Sesten Nota klasörüne yeni eser; tempo ×2 ve ölçü başı ayarı', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await dlg.getByTestId('audio-file').setInputFiles(wavPath);
  await expect(page.locator('.notice')).toContainText('Sesten nota hazır', { timeout: 30_000 });
  await expect(page.getByLabel('Eser adı')).toHaveValue('Türkü denemesi');
  const notes = page.getByTestId('score').locator('svg g.note');
  await expect(notes.first()).toBeVisible();
  const n = await notes.count();
  expect(n).toBeGreaterThanOrEqual(25);
  await expect(page.locator('.meta-line')).toContainText('La minör');
  const tempo = async () => Number((await page.locator('.tune .tune-label').first().textContent())!.match(/♩=(\d+)/)![1]);
  const t1 = await tempo();
  expect(t1).toBeGreaterThanOrEqual(88);
  expect(t1).toBeLessThanOrEqual(97);

  const measures = page.getByTestId('score').locator('svg g.measure:not([id^="pad-"])');
  const before = await measures.count();
  await page.getByRole('button', { name: 'Tempo iki katı' }).click();
  await expect.poll(tempo).toBeGreaterThanOrEqual(t1 * 2 - 1);
  await expect.poll(() => measures.count()).toBeGreaterThan(before);
  await page.getByRole('button', { name: 'Geri al', exact: true }).click();
  await expect.poll(tempo).toBe(t1);
  // Ölçü ilk notayla başlar (baş es yok); ▶ ölçü başını bir on altılık kaydırır: başta on altılık es.
  await expect(measures.first().locator('g.rest')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ölçü başı bir on altılık ileri' }).click();
  await expect(measures.first().locator('g.rest').first()).toBeVisible();
  await expect(page.getByTestId('score').locator('svg g.rest').first()).toBeVisible();

  // Sesten Nota klasöründe.
  await page.getByRole('button', { name: 'Eserler ve klasörler' }).click();
  const sheet = page.getByRole('dialog', { name: 'Eserler' });
  await sheet.getByRole('navigation', { name: 'Klasörler' }).getByRole('button', { name: /Sesten Nota/ }).click();
  await expect(sheet.getByRole('list', { name: 'Eser listesi' })).toContainText('Türkü denemesi');
});

test('mikrofondan kayıt (sahte mikrofon) nota yazar', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await dlg.getByRole('button', { name: '● Kaydı başlat' }).click();
  await expect(dlg.locator('.rec-time')).toContainText('0:0', { timeout: 10_000 });
  // Düzey göstergesi oynar (ses bağlamı çalışıyor; iPhone'da askıda kalmamalı)
  await expect.poll(async () => Number(/width:\s*(\d+)/.exec((await dlg.locator('.meter span').getAttribute('style')) ?? '')?.[1] ?? 0), { timeout: 8000 }).toBeGreaterThan(0);
  await page.waitForTimeout(6000);
  await dlg.getByRole('button', { name: /Bitir/ }).click();
  await expect(page.locator('.notice')).toContainText('Sesten nota hazır', { timeout: 30_000 });
  await expect(page.getByLabel('Eser adı')).toHaveValue(/^Ses kaydı/);
  expect(await page.getByTestId('score').locator('svg g.note').count()).toBeGreaterThanOrEqual(5);
});

test('yaylı grubu kaydı: bütün partiler ayrı portelerde (adlar, viyola Do anahtarı); parti sayısı ayarı', async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page);
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await dlg.getByLabel('Kayıttaki müzik').selectOption('strings');
  await dlg.getByTestId('audio-file').setInputFiles(quartetPath);
  await expect(page.locator('.notice')).toContainText('4 parti (Keman I, Keman II, Viyola, Viyolonsel)', { timeout: 90_000 });
  await expect(page.getByLabel('Eser adı')).toHaveValue('Dörtlü provası');
  const score = page.getByTestId('score');
  for (const name of ['Keman I', 'Keman II', 'Viyola', 'Viyolonsel']) await expect(score.locator('svg').getByText(name, { exact: true }).first()).toBeVisible();
  const measures = score.locator('svg g.measure:not([id^="pad-"])');
  const staves = score.locator('svg g.measure:not([id^="pad-"]) g.staff');
  await expect.poll(async () => (await staves.count()) / (await measures.count())).toBe(4);
  // 3/4, ♩≈96
  const tempo = Number((await page.locator('.tune .tune-label').first().textContent())!.match(/♩=(\d+)/)![1]);
  expect(tempo).toBeGreaterThanOrEqual(92);
  expect(tempo).toBeLessThanOrEqual(100);
  // Ayar şeridi: 3 partiye indir
  await page.getByLabel('Parti sayısı').selectOption('3');
  await expect.poll(async () => (await staves.count()) / (await measures.count())).toBe(3);
  // Eser ayarlarında düzen "Partisyon", anahtar seçimi imlecin portesinde
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  await expect(page.getByLabel('Düzen')).toHaveValue('ensemble');
  // Tek ezgiye geç: tek porte
  await page.getByLabel('Kayıttaki müzik').selectOption('melody');
  await expect.poll(async () => (await staves.count()) / (await measures.count())).toBe(1);
});

test('tekrar eden bölüm röprizle yazılır (trafik); "Tek düze" seçilince açık yazılır', async ({ page }) => {
  test.setTimeout(90_000);
  await ready(page);
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await expect(dlg.getByLabel('Tekrarlar')).toHaveValue('trafik');
  await dlg.getByLabel('Kayıttaki müzik').selectOption('melody');
  await dlg.getByTestId('audio-file').setInputFiles(repeatPath);
  await expect(page.locator('.notice')).toContainText('trafik: 1 röpriz (12 ölçü yerine 8)', { timeout: 60_000 });
  const measures = page.getByTestId('score').locator('svg g.measure:not([id^="pad-"])');
  await expect(measures).toHaveCount(8);
  // Tekrar çizgisi (:‖) çizilir
  await expect(page.getByTestId('score').locator('svg g.barLine').first()).toBeAttached();
  // Ayar şeridinden tek düzeye geç: bütün ölçüler açık
  await page.locator('.tune').getByLabel('Tekrarlar').selectOption('acik');
  await expect(measures).toHaveCount(12);
  await page.locator('.tune').getByLabel('Tekrarlar').selectOption('trafik');
  await expect(measures).toHaveCount(8);
});

test('mikrofon izni yoksa Türkçe neden ve çözüm kayıt düğmesinin hemen altında görünür', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
  });
  await ready(page);
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await dlg.getByRole('button', { name: '● Kaydı başlat' }).click();
  const err = dlg.getByRole('alert');
  await expect(err).toContainText('Mikrofon izni verilmedi');
  await expect(err).toContainText('Safari → Mikrofon');
  await expect(err).toContainText('Dosya seç');
  await expect(err).toBeInViewport();
});

test('uygulama içi tarayıcıda (mikrofon erişimi yok) Safari önerilir', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
  });
  await ready(page);
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await dlg.getByRole('button', { name: '● Kaydı başlat' }).click();
  await expect(dlg.getByRole('alert')).toContainText("Safari'de açın");
});

test('doğrudan örnek alınamazsa MediaRecorder kaydıyla yine nota yazılır', async ({ page }) => {
  await page.addInitScript(() => {
    AudioContext.prototype.createScriptProcessor = () => {
      throw new Error('yok');
    };
  });
  await ready(page);
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await dlg.getByRole('button', { name: '● Kaydı başlat' }).click();
  await expect(dlg.locator('.rec-time')).toContainText('0:0', { timeout: 10_000 });
  await page.waitForTimeout(5000);
  await dlg.getByRole('button', { name: /Bitir/ }).click();
  await expect(page.locator('.notice')).toContainText('Sesten nota hazır', { timeout: 30_000 });
  expect(await page.getByTestId('score').locator('svg g.note').count()).toBeGreaterThanOrEqual(3);
});

test('ses yolu sessiz kalırsa (iPhone: kesintiye uğrayan ses bağlamı) uyarı çıkar, kayıt MediaRecorder dosyasından yine yazılır', async ({ page }) => {
  await page.addInitScript(() => {
    // Mikrofon kaynağı yerine girişi olmayan bir düğüm: örnekler hep sıfır (sayısal sessizlik).
    (window as unknown as { __yeniden: number }).__yeniden = 0;
    AudioContext.prototype.createMediaStreamSource = function (this: AudioContext) {
      (window as unknown as { __yeniden: number }).__yeniden++;
      return this.createGain() as unknown as MediaStreamAudioSourceNode;
    };
  });
  await ready(page);
  await expect(page.getByRole('button', { name: 'Sesten nota' })).toBeVisible();
  await page.getByRole('button', { name: 'Sesten nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sesten nota' });
  await expect(dlg.locator('.surum')).toContainText('Sürüm 20');
  await dlg.getByRole('button', { name: '● Kaydı başlat' }).click();
  await expect(dlg.locator('.rec-time')).toContainText('0:0', { timeout: 10_000 });
  // Bağlam iki kez yeniden kurulur, sonra uyarı (teknik durumla) görünür.
  const alert = dlg.getByRole('alert');
  await expect(alert).toContainText('Mikrofondan ses gelmiyor', { timeout: 8000 });
  await expect(alert).toContainText('Teknik durum: bağlam running');
  await expect(alert).toContainText('yeniden 2');
  expect(await page.evaluate(() => (window as unknown as { __yeniden: number }).__yeniden)).toBe(3);
  await page.waitForTimeout(2000);
  await dlg.getByRole('button', { name: /Bitir/ }).click();
  await expect(page.locator('.notice')).toContainText('Sesten nota hazır', { timeout: 30_000 });
  expect(await page.getByTestId('score').locator('svg g.note').count()).toBeGreaterThanOrEqual(3);
});
