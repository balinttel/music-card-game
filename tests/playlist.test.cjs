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

async function library(t, direct = false) {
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
  await page.goto(base + 'manage.html' + (direct ? '?import=spotify' : ''));
  if (!direct) await page.locator('#open-import').click();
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

const playlistId = '5hAC4oIL7LG6TVgaUBVpKs';
const link = 'https://open.spotify.com/playlist/' + playlistId;
const provider = 'https://api.qrsong.io/spotify/playlists';

test('accepts Spotify playlist links and URIs only, excluding tracks and lookalike domains', async () => {
  const { spotifyPlaylistId } = await import('../assets/qrsong-playlist.mjs');
  for (const input of [link, link + '?si=123#foo', 'spotify:playlist:' + playlistId,
    link.replace('/playlist/', '/intl-hu/playlist/'), link.replace('/playlist/', '/embed/playlist/')]) {
    assert.equal(spotifyPlaylistId(input), playlistId);
  }
  for (const input of [link.replace('open.', 'fake.'), link.replace('open.', 'hello@open.'),
    link.replace('playlist/', 'track/'), link + 'x', link.replace('https:', 'http:'), 'unrelated']) {
    assert.equal(spotifyPlaylistId(input), null);
  }
});

test('direct link loads all tracks via QRSong, preserves order, and sends no Spotify share tokens', async t => {
  const page = await library(t, true);
  const calls = [];
  const song = { name: 'Song', artist: 'Singer', trueYear: 1981, releaseDate: '2023-01-01', id: known };
  const tracks = [song, { ...song, id: other }, { name: 'Last', artist: 'Singer', releaseDate: '2021-02-03',
    spotifyLink: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT', youtubeId: 'dQw4w9WgXcQ' }];
  await page.route(provider + '**', route => {
    const request = route.request();
    calls.push([request.url(), request.postDataJSON()]);
    const data = request.url() === provider ? { playlistId, name: 'Public mix', numberOfTracks: 4 } :
      { tracks, totalTracks: 3, skippedTracks: { total: 1 } };
    return route.fulfill({ json: { success: true, data } });
  });
  await page.locator('#playlist-link').fill(link + '?si=private&pt=secret');
  await page.locator('#load-link').click();
  await page.locator('#review').waitFor();
  assert.deepEqual(calls, [[provider, { cache: 1, slug: 0, playlistId, locale: 'en' }],
    [provider + '/tracks', { cache: 1, slug: 0, playlistId, allowDuplicates: true }]]);
  assert.match(await page.locator('#provider-summary').textContent(), /3 of 4 tracks.*Skipped by QRSong: 1/);
  assert.equal(await page.locator('#review-stats').textContent(), '3 ready · 1 duplicate');
  assert.equal(await page.locator('#import-name').inputValue(), 'Public mix');
  assert.equal(await page.evaluate(() => localStorage.getItem('myster.deck.library')), null);
  await page.locator('#skip-duplicates').check();
  assert.equal(await page.locator('#import-csv').textContent(), 'Import 2 songs');
  await page.locator('#skip-duplicates').uncheck();
  await page.locator('#import-csv').click();
  const cards = await page.evaluate(() => JSON.parse(localStorage.getItem('myster.deck.library')).decks.at(-1).cards);
  assert.deepEqual(cards.map(card => card.year), [1981, 1981, 2021]);
  assert.equal(cards[1].spotifyUrl, 'https://open.spotify.com/track/' + other);
  assert.ok(cards.every(card => !card.youtubeId && !card.qrPayload));
  await page.locator('#play-deck').click();
  await page.getByText('Card 1 of 3').waitFor();
  assert.equal(await page.locator('#deck-mode').inputValue(), 'qrsong');
});

test('failed and cancelled QRSong lookups leave the deck untouched and local import available', async t => {
  const page = await library(t);
  const field = page.locator('#playlist-link');
  await field.fill(link);
  await page.route(provider, route => route.fulfill({ status: 429 }));
  await page.locator('#load-link').click();
  await page.locator('#playlist .error').filter({ hasText: 'busy' }).waitFor();
  await page.unroute(provider);
  let release;
  const waiting = new Promise(resolve => { release = resolve; });
  await page.route(provider, async route => {
    await waiting;
    await route.fulfill({ json: { success: true, data: { playlistId, name: 'Stale' } } });
  });
  await Promise.all([page.waitForRequest(provider), page.locator('#load-link').click()]);
  await page.keyboard.press('Escape');
  release();
  await page.locator('#open-import').click();
  await page.locator('#csv-file').setInputFiles(path.join(__dirname, '../decks/myster-starter.csv'));
  await page.locator('#review').waitFor();
  assert.equal(await page.locator('#import-name').inputValue(), 'myster-starter');
  assert.equal(await page.locator('#review-stats').textContent(), '21 ready');
  assert.equal(await page.evaluate(() => localStorage.getItem('myster.deck.library')), null);
});
