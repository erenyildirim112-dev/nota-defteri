import { expect, test } from '@playwright/test';

const n = (pitch: string | null, dur: string, extra: Record<string, unknown> = {}) => ({
  rest: pitch === null, pitches: pitch ? [pitch] : [], dur, dots: 0, tie: false, triplet: false, chord: null, lyric: null, ...extra,
});

const SCORE = {
  title: 'Fotoğraftaki Ezgi',
  composer: 'Anonim',
  key: { fifths: 1, mode: 'major' },
  meter: { count: 3, unit: 4 },
  tempo: 100,
  clef: 'G',
  measures: [
    { left: 'normal', right: 'single', notes: [n('G4', 'q', { chord: 'G' }), n('B4', 'q'), n('D5', 'q')] },
    { left: 'normal', right: 'single', notes: [n('F#5', 'h', { chord: 'D7' }), n('E5', 'e'), n('D5', 'e')] },
    { left: 'normal', right: 'end', notes: [n('G5', 'h')] },
  ],
  uncertain: [{ measure: 2, note: 'Sekizliklerin kirişi silik' }],
};

test('fotoğraftan nota: sayfa hazırlanır, sunucuya gider, sonuç Fotoğraftan Nota klasörüne açılır; süresi tutmayan ölçü listelenir', async ({ page }) => {
  let sent: { images: { media_type: string; data: string; label: string }[] } | null = null;
  await page.route('**/api/fotograftan-nota', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sonuc: SCORE }) });
  });
  await page.goto('./');
  const score = page.getByTestId('score');
  await expect(score.locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  // "Fotoğraf": uygulamanın kendi notasının ekran görüntüsü (iki sistem).
  const shot = await score.screenshot();

  await page.getByRole('button', { name: 'Fotoğraftan nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Fotoğraftan nota' });
  await dlg.getByTestId('photo-files').setInputFiles({ name: 'sayfa1.png', mimeType: 'image/png', buffer: shot });
  await expect(dlg.getByRole('img', { name: 'Sayfa 1' })).toBeVisible();
  await dlg.getByRole('button', { name: /Notaya çevir/ }).click();

  await expect(page.locator('.notice')).toContainText('Fotoğraftan nota hazır', { timeout: 20_000 });
  expect(sent).not.toBeNull();
  const labels = sent!.images.map((i) => i.label);
  expect(labels[0]).toBe('Sayfa 1 — tam görüntü');
  expect(labels.filter((l) => l.includes('şerit')).length).toBe(2);
  expect(sent!.images.every((i) => i.media_type === 'image/jpeg' && /^[A-Za-z0-9+/]+=*$/.test(i.data))).toBe(true);

  await expect(page.getByLabel('Eser adı')).toHaveValue('Fotoğraftaki Ezgi');
  await expect(page.locator('.meta-line')).toContainText('Sol majör');
  await expect(score.locator('svg g.note')).toHaveCount(7);
  const report = page.getByRole('region', { name: 'Gözden geçirilecek yerler' });
  await expect(report).toContainText('3. ölçü');
  await expect(report).toContainText('Sekizliklerin kirişi silik');

  await page.getByRole('button', { name: 'Eserler ve klasörler' }).click();
  const sheet = page.getByRole('dialog', { name: 'Eserler' });
  await sheet.getByRole('navigation', { name: 'Klasörler' }).getByRole('button', { name: /Fotoğraftan Nota/ }).click();
  await expect(sheet.getByRole('list', { name: 'Eser listesi' })).toContainText('Fotoğraftaki Ezgi');
});

test('fotoğraftan nota: sunucu hatası Türkçe gösterilir', async ({ page }) => {
  await page.route('**/api/fotograftan-nota', (route) =>
    route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ hata: 'Çok sık istek: birkaç dakika sonra yeniden deneyin' }) }),
  );
  await page.goto('./');
  const score = page.getByTestId('score');
  await expect(score.locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  const shot = await score.screenshot();
  await page.getByRole('button', { name: 'Fotoğraftan nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Fotoğraftan nota' });
  await dlg.getByTestId('photo-files').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: shot });
  await dlg.getByRole('button', { name: /Notaya çevir/ }).click();
  await expect(dlg.getByRole('alert')).toContainText('Çok sık istek');
});

const w = (pitch: string | string[] | null, dur: string, extra: Record<string, unknown> = {}) => ({
  ...n(Array.isArray(pitch) ? null : pitch, dur, { grace: false, artic: [], dyn: null, ...extra }),
  ...(Array.isArray(pitch) ? { rest: false, pitches: pitch } : {}),
});
const meas = (notes: unknown[], lower: unknown[] | null, extra: Record<string, unknown> = {}) => ({
  left: 'normal', right: 'single', ending: null, sign: null, jump: null, notes, lower, ...extra,
});

test('fotoğraftan nota: eğik fotoğraf düzeltilir, piyano okuması, süresi tutmayan ölçü ikinci kez okunur', async ({ page }) => {
  const FIRST = {
    pitchMode: 'written', title: 'Piyano Parçası', composer: '', key: { fifths: 1, mode: 'major' }, meter: { count: 3, unit: 4 }, tempo: 90,
    clef: 'G', lowerClef: 'F',
    measures: [
      meas([w('G4', 'q', { dyn: 'p' }), w('B4', 'q'), w('D5', 'q', { artic: ['stacc'] })], [w(['G2', 'D3'], 'h', { dots: 1 })]),
      meas([w('F5', 'h')], [w('D3', 'h', { dots: 1 })]), // üst porte eksik: ikinci okumaya gider
      meas([w('G5', 'h', { dots: 1, artic: ['ferm'] })], [w('G2', 'h', { dots: 1 })], { right: 'end' }),
    ],
    uncertain: [],
  };
  const requests: { images: { label: string }[]; mode?: string; repair?: { problems: { measure: number }[] } }[] = [];
  await page.route('**/api/fotograftan-nota', async (route) => {
    const body = route.request().postDataJSON();
    requests.push(body);
    const reply = body.repair
      ? { duzeltme: { measures: [{ number: 2, measure: meas([w('F5', 'h'), w('E5', 'q')], [w('D3', 'h', { dots: 1 })]) }], uncertain: [] } }
      : { sonuc: FIRST };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply) });
  });
  await page.goto('./');
  const score = page.getByTestId('score');
  await expect(score.locator('svg g.note').first()).toBeVisible({ timeout: 30_000 });
  const shot = await score.screenshot();
  // "Eğik çekilmiş fotoğraf": ekran görüntüsünü 3° döndür.
  const tilted: string = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const a = (3 * Math.PI) / 180;
    const c = document.createElement('canvas');
    c.width = Math.ceil(img.width * Math.cos(a) + img.height * Math.sin(a));
    c.height = Math.ceil(img.width * Math.sin(a) + img.height * Math.cos(a));
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.translate(c.width / 2, c.height / 2);
    x.rotate(a);
    x.drawImage(img, -img.width / 2, -img.height / 2);
    return c.toDataURL('image/png').split(',')[1];
  }, shot.toString('base64'));

  await page.getByRole('button', { name: 'Fotoğraftan nota' }).click();
  const dlg = page.getByRole('dialog', { name: 'Fotoğraftan nota' });
  await dlg.getByLabel('Okunacak').selectOption('piano');
  await dlg.getByTestId('photo-files').setInputFiles({ name: 'egik.png', mimeType: 'image/png', buffer: Buffer.from(tilted, 'base64') });
  await dlg.getByRole('button', { name: /Notaya çevir/ }).click();

  await expect(page.locator('.notice')).toContainText('1 ölçü ikinci okumada düzeldi', { timeout: 20_000 });
  expect(requests).toHaveLength(2);
  expect(requests[0].mode).toBe('piano');
  // Eğiklik düzeltildiği için iki sistem yine iki şeride ayrılır.
  expect(requests[0].images.filter((i) => i.label.includes('şerit')).length).toBe(2);
  expect(requests[1].repair!.problems.map((p) => p.measure)).toEqual([2]);

  await expect(page.getByLabel('Eser adı')).toHaveValue('Piyano Parçası');
  await expect(page.locator('.notice')).toContainText('3 ölçü');
  // Her ölçüde iki porte (sağ el + sol el).
  const measures = await score.locator('svg g.measure').count();
  await expect(score.locator('svg g.staff')).toHaveCount(measures * 2);
  await expect(score.locator('svg g.dynam')).toHaveCount(1);
  await expect(score.locator('svg g.fermata')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Gözden geçirilecek yerler' })).toHaveCount(0);
});
