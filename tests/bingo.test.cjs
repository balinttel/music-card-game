const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

test('bingo credits separate the act type from guests and survive playlist export and import', async () => {
  const { bingoCreditLabel, bingoCredits } = await import('../assets/bingo.mjs');
  const { cardFields, normalizeCard } = await import('../assets/cards.mjs');
  const { parsePlaylists, reviewTracks } = await import('../assets/playlist.mjs');
  const papa = require('../assets/vendor/papaparse.js');
  const group = normalizeCard({
    title: 'Fixture', artist: 'Test & Friends', year: 1999, youtubeId: 'Fixture0001',
    artistType: 'group', featuredArtists: 'Guest Artist',
  });
  assert.equal(bingoCreditLabel(group), 'Group · Feat. Guest Artist');
  assert.equal(bingoCreditLabel({ artist: 'Mariah Carey' }), 'Solo artist');
  assert.equal(bingoCreditLabel({ artist: 'The Pogues', title: 'Song (feat. Kirsty MacColl)' }), 'Group · Feat. Kirsty MacColl');
  assert.equal(bingoCredits({ artist: 'Unknown & Another' }).type, undefined);
  assert.throws(() => normalizeCard({ ...group, artistType: 'invalid' }), /artist type/);
  const csv = papa.unparse({ fields: cardFields, data: [group] });
  const [list] = parsePlaylists(csv, 'Songs', papa);
  const [entry] = reviewTracks(list.rows, []);
  assert.deepEqual(entry.card, group);
});

test('Christmas songs contain classified recordings in both playback modes', async () => {
  const { cardPayload, normalizeLibrary } = await import('../assets/cards.mjs');
  const { bingoCredits } = await import('../assets/bingo.mjs');
  const raw = JSON.parse(readFileSync(path.join(__dirname, '../decks/myster-base-decks.json')));
  const { decks } = normalizeLibrary(raw);
  for (const candidate of decks) {
    assert.ok(candidate.cards.some(card => bingoCredits(card).type && cardPayload(card, 'qrsong')), candidate.name);
  }
  const deck = decks.find(candidate => candidate.id === 'base-christmas');
  assert.equal(deck.cards.length, 30);
  assert.equal(deck.cards.filter(card => cardPayload(card, 'qrsong')).length, 30);
  assert.equal(deck.cards.filter(card => cardPayload(card, 'youtube')).length, 29);
  assert.equal(new Set(deck.cards.map(card => card.spotifyUrl)).size, 30);
  const credits = deck.cards.map(bingoCredits);
  for (const type of ['solo', 'group', 'collaboration']) assert.ok(credits.some(credit => credit.type === type));
  assert.ok(credits.every(credit => credit.type));
  assert.ok(credits.some(credit => credit.type === 'group' && credit.featured));
});

test('bingo answers stay concealed until reveal and featured artists print on the back', async t => {
  const { chromium } = require('playwright');
  const { startServer } = await import('../server/local.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(async () => {
    try { await browser.close(); }
    finally { server.close(); }
  });
  const page = await browser.newPage({ viewport: { width: 393, height: 851 } });
  page.setDefaultTimeout(12000);
  await page.goto(origin + '/deck.html?deck=base-christmas&mode=youtube&bingo=1');
  await page.getByText('Card 1 of 29').waitFor();
  assert.equal(await page.locator('#bingo-credit').isVisible(), false);
  const credits = new Set();
  while (await page.getByRole('button', { name: 'Next card' }).isEnabled()) {
    await page.getByRole('button', { name: 'Reveal', exact: true }).click();
    credits.add(await page.locator('#bingo-credit').innerText());
    await page.getByRole('button', { name: 'Next card' }).click();
  }
  assert.ok(credits.has('Solo artist'));
  assert.ok(credits.has('Group'));

  await page.goto(origin + '/print.html?deck=base-christmas&bingo=1');
  await page.locator('#choose-print-cards').click();
  await page.getByRole('button', { name: 'Clear shown' }).click();
  await page.getByLabel('Find cards').fill('Kirsty MacColl');
  await page.getByRole('button', { name: 'Select all shown' }).click();
  await page.getByRole('button', { name: 'Apply selection' }).click();
  const front = page.getByRole('region', { name: 'QR side' });
  const back = page.getByRole('region', { name: 'Answer side' });
  await front.locator('.print-card svg').waitFor();
  assert.equal(await front.getByText('Kirsty MacColl').count(), 0);
  assert.equal(await back.locator('.print-credits').innerText(), 'Group · Feat. Kirsty MacColl');
});
