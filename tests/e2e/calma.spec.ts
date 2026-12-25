import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

async function ready(page: Page) {
  await page.goto('./');
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
}

test('Çal: ses dosyalarını yükler, çalınan notayı vurgular, Dur ile durur', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: /^Çal/ }).click();
  const stop = page.getByRole('button', { name: /^Durdur/ });
  await expect(stop).toBeVisible({ timeout: 20_000 });
  // Vurgulama stili çalınan olay için eklenir.
  const playStyles = () => page.evaluate(() => [...document.querySelectorAll('style')].filter((s) => s.textContent?.includes('--play')).length);
  await expect.poll(playStyles, { timeout: 10_000 }).toBe(1);
  await stop.click();
  await expect(page.getByRole('button', { name: /^Çal/ })).toBeVisible();
  await expect.poll(playStyles).toBe(0);
});

test('Metronom ayarı hatırlanır', async ({ page }) => {
  await ready(page);
  const m = page.getByRole('button', { name: 'Metronom' });
  await expect(m).toHaveAttribute('aria-pressed', 'false');
  await m.click();
  await expect(m).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Metronom' })).toHaveAttribute('aria-pressed', 'true');
});

test('Bütün eser Si♭ klarnet için: ton yükselir, düzenleme açık kalır; Konser\'e dönünce geri gelir', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  await page.getByRole('combobox', { name: 'Perde gösterimi' }).selectOption('calgi:klarnet-sib');
  await expect(page.locator('.meta-line')).toContainText('Si minör');
  await expect(page.locator('.page-part')).toHaveText('Klarnet (Si♭)');
  await expect(page.getByRole('toolbar', { name: 'Nota klavyesi' })).toBeVisible();
  await page.getByRole('button', { name: 'Konser perdesine dön' }).click();
  await expect(page.locator('.meta-line')).toContainText('La minör');
  await expect(page.locator('.page-part')).toHaveCount(0);
});

test('Transpoze +½: ton adı değişir, geri al eski hale döndürür', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  await page.getByRole('button', { name: 'Yarım ton yukarı' }).click();
  await expect(page.locator('.meta-line')).toContainText('Si♭ minör');
  await page.getByRole('button', { name: 'Geri al', exact: true }).click();
  await expect(page.locator('.meta-line')).toContainText('La minör');
});

test('Dışa aktarma: PDF, PNG, MusicXML, MIDI dosyaları iner; MusicXML geri açılır', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Paylaş / Dışa aktar' }).click();
  const get = async (name: string) => {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), page.getByRole('button', { name, exact: true }).click()]);
    return d;
  };
  const pdf = await get('PDF (A4)');
  expect(pdf.suggestedFilename()).toBe('Örnek Ezgi.pdf');
  expect(readFileSync((await pdf.path())!).subarray(0, 5).toString()).toBe('%PDF-');
  const png = await get('PNG (WhatsApp)');
  expect(readFileSync((await png.path())!).subarray(1, 4).toString()).toBe('PNG');
  const mid = await get('MIDI');
  expect(readFileSync((await mid.path())!).subarray(0, 4).toString()).toBe('MThd');
  const xml = await get('MusicXML');
  const xmlPath = (await xml.path())!;
  expect(readFileSync(xmlPath, 'utf8')).toContain('<score-partwise');

  await page.locator('input[type=file]').setInputFiles({ name: 'eser.musicxml', mimeType: 'text/xml', buffer: readFileSync(xmlPath) });
  await expect(page.getByRole('status').filter({ hasText: 'Açıldı' })).toBeVisible();
  await expect(page.getByTestId('score').locator('svg g.note')).toHaveCount(29);
});
