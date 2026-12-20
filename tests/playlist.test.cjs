const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const parser = require('../assets/vendor/papaparse.js');
const base = 'https://myster.test/';
const known = '4PTG3Z6ehGkBFwjybzWkR8';
const other = '0000000000000000000022';

test('playlist parser handles tabular exports and refuses malformed rows and URLs', async () => {
  const { parsePlaylists, reviewTracks } = await import('../assets/playlist.mjs');
  const text = 'Title\tArtist\tOriginal year\tYouTube URL\nFirst\tArtist\t1990\thttps://youtu.be/dQw4w9WgXcQ';
  const [list] = parsePlaylists(text, 'My mix', parser);
  const [item] = reviewTracks(list.rows, []);
  assert.equal(item.card.youtubeId, 'dQw4w9WgXcQ');
  assert.equal(item.card.year, 1990);
  assert.throws(() => parsePlaylists(text + '\nbad\trow', 'Test', parser), /column headings/);
  assert.throws(() => parsePlaylists('https://open.spotify.com/playlist/example', 'Test', parser), /exported/);
  const card = { title: 'Song', artist: 'Singer', spotifyUrl: 'https://open.spotify.com/track/' + other };
  const [conflict] = reviewTracks([card], [{ ...card, year: 1998 }, { ...card, year: 2001 }]);
  assert.equal(conflict.card.year, '');
});

async function library(t) {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://myster.test') return route.abort();
    const type = url.pathname.endsWith('.mjs') ? { contentType: 'text/javascript' } : {};
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname), ...type });
  });
  await page.goto(base + 'manage.html');
  await page.locator('#open-import').click();
  return page;
}

test('Spotify JSON supports playlist selection, exact year matching, review and mobile deck switching', async t => {
  const page = await library(t);
  const song = (trackName, id) => ({ track: { trackName, artistName: 'Band', trackUri: 'spotify:track:' + id } });
  const track = song('Second', other);
  const playlists = [{ name: 'Empty', items: [] },
    { name: 'House party', items: [song('First', known), track, track, { episode: {} }] }];
  await page.locator('#csv-file').setInputFiles({
    name: 'Playlist1.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ playlists })),
  });
  await page.locator('#list-picker').selectOption('1');
  assert.equal(await page.getByLabel('Year for First').inputValue(), '1987');
  assert.equal(await page.locator('#review-stats').textContent(), '1 ready · 1 needs a year · 1 invalid · 1 duplicate');
  assert.ok(await page.locator('#import-csv').isDisabled());
  assert.equal(await page.evaluate(() => localStorage.getItem('myster.deck.library')), null);
  await page.locator('#ready-only').check();
  assert.equal(await page.locator('#import-csv').textContent(), 'Import 1 song');
  await page.locator('#ready-only').uncheck();
  await page.getByRole('button', { name: 'Exclude' }).click();
  await page.locator('#jump-to-issue').click();
  assert.equal(await page.locator(':focus').getAttribute('aria-label'), 'Year for Second');
  await page.getByLabel('Year for Second').first().fill('2001');
  assert.ok(await page.locator('#jump-to-issue').isHidden());
  await page.locator('#import-csv').click();
  await page.getByText('Imported 2 songs.').waitFor();
  assert.equal(await page.locator('#deck-title').textContent(), 'House party');
  assert.equal(await page.locator('.qr-source').count(), 2);
  assert.equal(await page.locator('.yt-source').count(), 0);
  await page.locator('#play-deck').click();
  await page.getByText('Card 1 of 2').waitFor();
  assert.equal(await page.locator('#deck-mode').inputValue(), 'qrsong');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.locator('#deck-links a').first().click();
  await page.locator('#deck-title').filter({ hasText: 'My deck' }).waitFor();
  assert.equal(await page.locator('.song-row').count(), 5);
});

test('imports all 150 Exportify records and skips repeats when appending', async t => {
  const page = await library(t);
  const lines = Array.from({ length: 150 }, (_, i) =>
    'spotify:track:' + String(i).padStart(22, '0') + ',"Song, ' + i + '",Björk,1997-09-22');
  const file = {
    name: 'Long playlist.csv', mimeType: 'text/csv',
    buffer: Buffer.from(['Track URI,Track Name,Artist Name(s),Release Date', ...lines].join('\r\n')),
  };
  await page.locator('#csv-file').setInputFiles(file);
  await page.locator('#import-csv').click();
  await page.reload();
  assert.equal(await page.locator('.song-row').count(), 150);
  assert.match(await page.locator('.song-row').last().textContent(), /Song, 149Björk1997/);
  await page.locator('#open-import').click();
  await page.locator('#csv-file').setInputFiles(file);
  await page.locator('#destination').selectOption('append');
  assert.equal(await page.locator('#review-stats').textContent(), '0 ready · 150 duplicates');
  assert.ok(await page.locator('#import-csv').isDisabled());
  await page.locator('#skip-duplicates').uncheck();
  assert.ok(await page.locator('#import-csv').isEnabled());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.song-row').count(), 150);
});
