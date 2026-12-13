const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

test('QR deck conceals answers, remembers progress and can restart', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = 'https://myster.test/deck.html';
  await page.route('https://myster.test/**', route => {
    const file = new URL(route.request().url()).pathname;
    const type = file.endsWith('.mjs') ? { contentType: 'text/javascript' } : {};
    return route.fulfill({ path: path.join(__dirname, '..', file), ...type });
  });
  await page.goto(url);
  await page.locator('#qr svg').waitFor();
  assert.equal(await page.locator('#song').textContent(), '');
  await page.getByRole('button', { name: 'Reveal' }).click();
  assert.equal(await page.locator('#song').textContent(), 'Let It Be');
  await page.reload();
  await page.getByRole('heading', { name: 'Let It Be' }).waitFor();
  await page.getByRole('button', { name: 'Show QR again' }).click();
  await page.locator('#qr svg').waitFor();
  const next = page.getByRole('button', { name: 'Next card' });
  while (await next.isEnabled()) await next.click();
  await page.getByText('Deck complete.').waitFor();
  await page.getByRole('button', { name: 'Shuffle and restart' }).click();
  await page.getByText(/^Card 1 of /).waitFor();
  assert.deepEqual(errors, []);
});
