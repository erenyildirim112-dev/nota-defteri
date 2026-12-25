import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

async function ready(page: Page) {
  await page.goto('./');
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
}

const key = (page: Page, name: RegExp | string) => page.getByRole('toolbar', { name: 'Nota klavyesi' }).getByRole('button', { name });
const info = (page: Page) => page.getByTestId('edit-info');
const pitchBar = (page: Page) => page.getByRole('group', { name: 'Perde gösterimi' });

/** İlk notanın başına dokunur (seçer). */
async function selectFirst(page: Page) {
  const head = page.getByTestId('score').locator('svg g.note .notehead').first();
  await head.scrollIntoViewIfNeeded();
  const hb = (await head.boundingBox())!;
  await page.mouse.click(hb.x + hb.width / 2, hb.y + hb.height / 2);
}

test('Alto saksafon: yazılı perdede gösterilir, orada yapılan düzenleme konser perdesinde saklanır, gösterim hatırlanır', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  await page.getByRole('combobox', { name: 'Çalgı' }).selectOption('alto-sax');
  await expect(page.getByTestId('calgi-info')).toContainText('büyük altılı yukarı');
  // Örnek ezgide nota var: kâğıttan mı girildiği sorulur; duyulduğu gibi kalsın.
  await page.getByRole('button', { name: 'Hayır, duyulduğu gibi' }).click();
  await expect(pitchBar(page).getByRole('button', { name: 'Konser perdesi' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.page-part')).toHaveText('Konser perdesinde');

  await pitchBar(page).getByRole('button', { name: 'Yazılı perde' }).click();
  await expect(page.locator('.meta-line')).toContainText('Fa♯ minör');
  await expect(page.locator('.page-part')).toHaveText('Alto saksafon (Mi♭)');
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  // Konser La4 → yazılı Fa♯5; yazılı perdede bir basamak yukarı: Sol♯5.
  await selectFirst(page);
  await expect(info(page)).toContainText('Seçili: Fa♯5');
  await key(page, /^Perde yukarı/).click();
  await expect(info(page)).toContainText('Seçili: Sol♯5');
  // Konser perdesinde aynı nota Si4 (yazılı − büyük altılı).
  await pitchBar(page).getByRole('button', { name: 'Konser perdesi' }).click();
  await expect(page.locator('.meta-line')).toContainText('La minör');
  await expect(info(page)).toContainText('Seçili: Si4');

  await pitchBar(page).getByRole('button', { name: 'Yazılı perde' }).click();
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.meta-line')).toContainText('Fa♯ minör');
  await expect(pitchBar(page).getByRole('button', { name: 'Yazılı perde' })).toHaveAttribute('aria-pressed', 'true');
});

test('Kâğıttan girilmiş ezgi: klarnet seçilince kâğıttaki notalar korunur; aralık uyarısı; MusicXML <transpose>', async ({ page }) => {
  await ready(page);
  await selectFirst(page);
  await expect(info(page)).toContainText('Seçili: La4');
  await page.getByRole('button', { name: 'Eser ayarları' }).click();
  const calgi = page.getByRole('combobox', { name: 'Çalgı' });
  await calgi.selectOption('klarnet-sib');
  await page.getByRole('button', { name: 'Evet, kâğıttaki gibi kalsın' }).click();
  // Duyulan perde büyük ikili pes (konser Sol4, Sol minör); yazılı perdede kâğıttaki gibi La4, La minör.
  await expect(info(page)).toContainText('Seçili: Sol4');
  await expect(page.locator('.meta-line')).toContainText('Sol minör');
  await pitchBar(page).getByRole('button', { name: 'Yazılı perde' }).click();
  await expect(info(page)).toContainText('Seçili: La4');
  await expect(page.locator('.meta-line')).toContainText('La minör');

  // Pikolo için ezgi çok pes: uyarı ve kırmızı notalar.
  await calgi.selectOption('pikolo');
  await page.getByRole('button', { name: 'Hayır, duyulduğu gibi' }).click();
  await expect(page.locator('.range-note')).toContainText('Ses aralığı dışında');
  const warned = () => page.evaluate(() => [...document.querySelectorAll('style')].some((s) => s.textContent?.includes('var(--danger)')));
  await expect.poll(warned).toBe(true);
  await calgi.selectOption('klarnet-sib');
  await page.getByRole('button', { name: 'Hayır, duyulduğu gibi' }).click();
  await expect(page.locator('.range-note')).toHaveCount(0);

  await page.getByRole('button', { name: 'Paylaş / Dışa aktar' }).click();
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), page.getByRole('button', { name: 'MusicXML', exact: true }).click()]);
  const xml = readFileSync((await d.path())!, 'utf8');
  expect(xml).toContain('<part-name>Klarnet (Si♭)</part-name>');
  expect(xml).toContain('<transpose><diatonic>-1</diatonic><chromatic>-2</chromatic></transpose>');
  // Kâğıttaki ilk nota La4 (yazılı perde).
  expect(xml).toMatch(/<pitch><step>A<\/step><octave>4<\/octave><\/pitch>/);
});
