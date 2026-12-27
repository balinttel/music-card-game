import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { cardPayload } from '../assets/cards.mjs';
import { playableMix } from '../assets/deck-mix.mjs';
import { startServer } from '../server/local.mjs';

const output = process.argv[2];
if (!output) throw new Error('Pass a directory for the classical print files.');
await mkdir(output, { recursive: true });
const catalog = JSON.parse(await readFile(new URL('../decks/myster-base-decks.json', import.meta.url)));
const decks = catalog.decks.filter(deck => deck.id.startsWith('base-classical-'));
const manifest = [];
const server = startServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  const page = await browser.newPage({ serviceWorkers: 'block' });
  for (const deck of [...decks, { ...decks[0], sample: true }, { ...decks[0], sample: true, youtube: true }]) {
    await page.goto(`http://127.0.0.1:${server.address().port}/print.html?deck=${deck.id}`);
    await page.waitForFunction(id => document.querySelector('#active-deck').value === id, deck.id);
    const mode = deck.youtube ? 'youtube' : 'qrsong';
    if (deck.youtube) await page.selectOption('#print-mode', mode);
    const cards = playableMix([deck], mode).slice(0, deck.sample ? 12 : undefined);
    if (deck.sample) {
      assert.equal(cards.length, 12);
      await page.locator('#choose-print-cards').click();
      await page.locator('#select-none').click();
      for (const checkbox of (await page.locator('#print-selection input').all()).slice(0, cards.length)) {
        await checkbox.check();
      }
      await page.locator('#apply-print-cards').click();
    }
    await page.locator('#print:not([disabled])').filter({ hasText: /^Print$/ }).waitFor();
    await page.emulateMedia({ media: 'print' });
    const fronts = page.locator('.sheet[aria-label="QR side"]');
    const backs = page.locator('.sheet[aria-label="Answer side"]');
    assert.equal(await fronts.locator('.print-card svg').count(), cards.length);
    assert.equal(await fronts.count(), Math.ceil(cards.length / 12));
    assert.equal(await backs.count(), await fronts.count());
    const titles = await backs.locator('.print-card').allTextContents();
    for (const [index, card] of cards.entries()) {
      const reverse = index + 2 - 2 * (index % 3);
      assert.ok(titles[reverse].includes(card.title) && titles[reverse].includes(card.artist), card.title);
    }
    const size = await fronts.first().locator('.print-card').first().boundingBox();
    const guide = await fronts.first().locator('.print-calibration').boundingBox();
    assert.ok(Math.abs(size.width * 25.4 / 96 - 60) < 0.1);
    assert.ok(Math.abs(size.height * 25.4 / 96 - 60) < 0.1);
    assert.ok(Math.abs(guide.width * 25.4 / 96 - 50) < 0.1);
    const name = (deck.youtube ? 'classical-youtube-test' : deck.sample ? 'classical-scan-test' : deck.id.replace(/^base-/, '')) + '.pdf';
    await page.pdf({ path: join(output, name), preferCSSPageSize: true, printBackground: true });
    manifest.push({ name, payloads: cards.map(card => cardPayload(card, mode)) });
    console.log(`${name}: ${cards.length} cards`);
    await page.emulateMedia({ media: 'screen' });
  }
  console.log(JSON.stringify(manifest));
} finally {
  await browser?.close();
  server.close();
}
