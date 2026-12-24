import { expect, test, type Page } from '@playwright/test';

async function newEmpty(page: Page) {
  await page.goto('./');
  await expect(page.getByTestId('score').locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Yeni', exact: true }).click();
  await expect(page.getByTestId('score').locator('svg g.mRest')).toHaveCount(4);
}

async function tapStaff(page: Page, measure = 0, spaces = 2) {
  const staff = page.getByTestId('score').locator('svg g.measure:not([id^="pad-"])').nth(measure).locator('g.staff').first();
  await staff.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const lines = staff.locator(':scope > path');
  const top = (await lines.nth(0).boundingBox())!;
  const bottom = (await lines.nth(4).boundingBox())!;
  await page.mouse.click(top.x + top.width * 0.4, top.y + ((bottom.y - top.y) / 4) * spaces);
}

/** Telefonda seyrek araçlar "Diğer araçlar" menüsündedir. */
async function tool(page: Page, name: string | RegExp) {
  await page.getByRole('button', { name: 'Diğer araçlar' }).click();
  await page.getByRole('menuitem', { name }).click();
}

const pad = (page: Page) => page.getByRole('toolbar', { name: 'Nota klavyesi' });
const key = (page: Page, name: RegExp | string) => pad(page).getByRole('button', { name });

test('süsleme, legato bağı, prova harfi ve usul değişimi', async ({ page }) => {
  await newEmpty(page);
  const score = page.getByTestId('score');
  await tapStaff(page);
  for (const n of ['Do', 'Re', 'Mi', 'Fa']) await key(page, new RegExp(`^${n} yaz`)).click();
  await key(page, /^Süsleme/).click();
  await key(page, 'Tril').click();
  await expect(score.locator('svg g.trill')).toHaveCount(1);
  await key(page, /^Çarpma \(acciaccatura\)/).click();
  await expect(score.locator('svg g.note')).toHaveCount(5);
  // Ölçü paneli: prova harfi ve 2. ölçüden 3/4.
  await key(page, /^Ölçü: seçim/).click();
  await key(page, 'Prova işareti ekle (A, B, C…)').click();
  await expect(score.locator('svg g.reh')).toContainText('A');
  await tapStaff(page, 1);
  const usul = pad(page).getByLabel('2. ölçüden itibaren usul');
  await usul.selectOption('3/4');
  await expect(usul).toHaveValue('3/4');
  await expect.poll(() => score.locator('svg g.meterSig').count()).toBeGreaterThanOrEqual(2);
  await page.screenshot({ path: 'test-results/eksikler-isaretler.png' });
});

test('ölçü seçimi: seç, kopyala, yapıştır ve çoğalt', async ({ page }) => {
  await newEmpty(page);
  const score = page.getByTestId('score');
  await tapStaff(page);
  for (const n of ['Do', 'Re', 'Mi', 'Fa']) await key(page, new RegExp(`^${n} yaz`)).click();
  await tapStaff(page, 0);
  await key(page, /^Ölçü: seçim/).click();
  await key(page, /^Bu ölçüyü seç/).click();
  await expect(page.getByTestId('range-box')).toHaveCount(1);
  await key(page, /^Seçili ölçüleri kopyala/).click();
  await expect(page.getByTestId('toast')).toContainText('1 ölçü kopyalandı');
  await key(page, 'Ölçü seçimini kapat').click();
  await tapStaff(page, 2);
  await key(page, /^Panodakini/).click();
  await expect(score.locator('svg g.note')).toHaveCount(8);
  await expect(page.getByTestId('range-box')).toHaveCount(1);
  await key(page, /^Seçili ölçüleri arkasına/).click();
  await expect(score.locator('svg g.note')).toHaveCount(12);
});

test('sahne modu: sayfa çevirme ve çıkış', async ({ page }) => {
  await newEmpty(page);
  await tool(page, 'Sahne modu');
  const stage = page.getByRole('dialog', { name: 'Sahne modu' });
  await expect(stage.getByTestId('stage-page').locator('svg').first()).toBeVisible({ timeout: 30_000 });
  await expect(stage.locator('.stage-page')).toHaveText('1/1');
  await page.keyboard.press('PageDown');
  await expect(stage.locator('.stage-page')).toHaveText('1/1');
  await page.screenshot({ path: 'test-results/sahne.png' });
  await page.keyboard.press('Escape');
  await expect(stage).toHaveCount(0);
});

test('set listesi: oluştur, eser ekle, transpoze, sahneye çık', async ({ page }) => {
  await newEmpty(page);
  await tool(page, 'Set listeleri');
  const sheet = page.getByRole('dialog', { name: 'Set listeleri' });
  await sheet.getByLabel('Yeni liste adı').fill('Cumartesi düğünü');
  await sheet.getByRole('button', { name: 'Liste oluştur' }).click();
  await sheet.getByRole('button', { name: '＋ Açık eseri ekle' }).click();
  await expect(sheet.locator('.set-items li')).toHaveCount(1);
  await sheet.getByRole('button', { name: 'Yarım ton yukarı' }).click();
  await expect(sheet.locator('.set-items li')).toContainText('(+1)');
  await expect(sheet.getByTestId('set-total')).toContainText('1 eser');
  await sheet.getByRole('button', { name: 'Sahneye çık' }).click();
  await expect(page.getByRole('dialog', { name: 'Sahne modu' }).getByTestId('stage-page').locator('svg').first()).toBeVisible({ timeout: 30_000 });
});

test('kalem: çiz, sil; Hakkında; paylaşım bağlantısıyla açılış', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true }));
  await newEmpty(page);
  await tool(page, /^Kalem/);
  const layer = page.getByTestId('annotations');
  const box = (await page.getByTestId('score').locator('svg g.measure:not([id^="pad-"])').first().boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 30, { steps: 5 });
  await page.mouse.up();
  await expect(layer.locator('polyline')).toHaveCount(1);
  await page.getByRole('button', { name: 'Bitti' }).click();
  await expect(layer.locator('polyline')).toHaveCount(1);
  // Silgi
  await tool(page, /^Kalem/);
  await page.getByRole('button', { name: 'Silgi' }).click();
  await page.mouse.click(box.x + 40, box.y + 20);
  await expect(layer.locator('polyline')).toHaveCount(0);
  await page.getByRole('button', { name: 'Geri al', exact: true }).click();
  await expect(layer.locator('polyline')).toHaveCount(1);
  await page.getByRole('button', { name: 'Bitti' }).click();

  await page.getByRole('button', { name: 'Hakkında ve lisanslar' }).click();
  await expect(page.getByRole('dialog', { name: 'Hakkında' })).toContainText('Verovio');
  await page.getByRole('dialog', { name: 'Hakkında' }).getByRole('button', { name: 'Kapat' }).click();

  // Bağlantı: eser yeni sekmede yeni eser olarak açılır.
  await page.getByRole('textbox', { name: 'Eser adı' }).fill('Paylaşılan ezgi');
  await page.getByRole('button', { name: 'Paylaş / Dışa aktar' }).click();
  await page.getByRole('button', { name: 'Bağlantı', exact: true }).click();
  await expect(page.getByText('Bağlantı kopyalandı')).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toMatch(/#e=z/);
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.getByRole('status').filter({ hasText: 'Paylaşılan eser açıldı' })).toBeVisible({ timeout: 30_000 });
  expect(other.url()).not.toContain('#e=');
  // Kalem işaretleri kişiseldir, bağlantıya girmez.
  await expect(other.getByTestId('score').locator('svg g.mRest').first()).toBeVisible();
  await expect(other.getByTestId('annotations')).toHaveCount(0);
});

test('akort penceresi açılır', async ({ page }) => {
  await newEmpty(page);
  await tool(page, 'Akort aleti');
  const t = page.getByRole('dialog', { name: 'Akort aleti' });
  await expect(t.getByTestId('tuner-face')).toContainText('Başlatmak için dokunun');
  await t.getByLabel('Diyapazon (La)').selectOption('442');
  await expect(t.getByRole('button', { name: 'La 442 Hz çal' })).toBeVisible();
});
