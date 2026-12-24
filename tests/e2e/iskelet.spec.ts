import { expect, test } from '@playwright/test';

test('örnek ezgi çizilir, değişiklik otomatik kaydedilir ve yeniden açılışta korunur', async ({ page }) => {
  await page.goto('./');
  const score = page.getByTestId('score');
  await expect(score.locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  expect(await score.locator('svg g.note').count()).toBe(29);
  expect(await score.locator('svg g.measure:not([id^="pad-"])').count()).toBe(8);

  // Porte ekrandan taşmaz.
  const box = await score.locator('svg').first().boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(430);
  const docWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(docWidth).toBeLessThanOrEqual(430);

  const title = page.getByLabel('Eser adı');
  await title.fill('Düğün Açılışı');
  await expect(page.getByTestId('save-status')).toHaveText('✓ Kaydedildi');

  await page.reload();
  await expect(page.getByLabel('Eser adı')).toHaveValue('Düğün Açılışı');
});

test('usul değişince eser yeniden ölçülür; geri al eski hâline döner', async ({ page }) => {
  await page.goto('./');
  const score = page.getByTestId('score');
  await expect(score.locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  await page.getByRole('combobox', { name: /^Usul/ }).selectOption('3/4');
  await expect(score.locator('svg g.measure:not([id^="pad-"])')).toHaveCount(10);
  await expect(page.locator('.meta-line')).toContainText('3/4');
  await page.getByRole('button', { name: 'Geri al', exact: true }).click();
  await expect(score.locator('svg g.measure:not([id^="pad-"])')).toHaveCount(8);
  await page.getByRole('button', { name: 'Yinele' }).click();
  await expect(score.locator('svg g.measure:not([id^="pad-"])')).toHaveCount(10);
});

test('satırda ölçü sayısı ayarı satırları değiştirir', async ({ page }) => {
  await page.goto('./');
  const score = page.getByTestId('score');
  await expect(score.locator('svg g.system')).toHaveCount(2, { timeout: 30_000 });
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  await page.getByLabel('Satırda ölçü').selectOption('2');
  await expect(score.locator('svg g.system')).toHaveCount(4);
});

test('Yeni: mevcut eser kaybolmaz, yeni eser boş ölçülerle açılır', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Yeni', exact: true }).click();
  await expect(page.getByLabel('Eser adı')).toHaveValue('Adsız eser');
  await expect(page.getByTestId('score').locator('svg g.mRest')).toHaveCount(4);
  await page.getByRole('button', { name: 'Eserler ve klasörler' }).click();
  const list = page.getByRole('list', { name: 'Eser listesi' });
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(list.getByText('Örnek Ezgi')).toHaveCount(1);
});

test('yakınlaştırma: porte büyür, sayfa içinde kayar, ayar hatırlanır; sayfa başlığı eser adını gösterir', async ({ page }) => {
  await page.goto('./');
  const score = page.getByTestId('score');
  await expect(score.locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.page-title')).toHaveText('Örnek Ezgi');
  // Çizim yenilenirken SVG bir an yerinden kalkabilir: ölçüm null dönerse 0 sayılır, bekleme sürer.
  const height = async () => (await score.locator('svg').first().boundingBox())?.height ?? 0;
  await expect.poll(height, { timeout: 20_000 }).toBeGreaterThan(0);
  const before = await height();

  await page.getByRole('button', { name: 'Yakınlaştır' }).click();
  await page.getByRole('button', { name: 'Yakınlaştır' }).click();
  await expect(page.locator('.zoom-val')).toHaveText('%130');
  await expect
    .poll(height, { timeout: 20_000 })
    .toBeGreaterThan(before * 1.2);
  // Belge yana taşmaz; kaydırma sayfanın içinde.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(430);

  await page.reload();
  await expect(page.locator('.zoom-val')).toHaveText('%130');
  await page.getByRole('button', { name: 'Uzaklaştır' }).click();
  await page.getByRole('button', { name: 'Uzaklaştır' }).click();
  await expect(page.locator('.zoom-val')).toHaveText('%100');
});

test('Eser ayarları ve Paylaş paneli: düğme durumu, kapatma; panel açıkken tuş takımı çalışır', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  const ayar = page.getByRole('button', { name: 'Eser ayarları' });
  await expect(ayar).toHaveAttribute('aria-expanded', 'false');
  await ayar.click();
  await expect(ayar).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByLabel('Besteci / söz')).toBeVisible();
  // Paylaş açılınca ayar paneli kapanır.
  await page.getByRole('button', { name: 'Paylaş / Dışa aktar' }).click();
  await expect(page.getByLabel('Besteci / söz')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'PDF (A4)' })).toBeVisible();
  await page.getByRole('button', { name: 'Sekizlik (4)' }).click();
  await expect(page.getByRole('button', { name: 'Sekizlik (4)' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Paneli kapat' }).click();
  await expect(page.getByRole('button', { name: 'PDF (A4)' })).toHaveCount(0);
});
