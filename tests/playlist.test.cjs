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
  const context = await browser.newContext({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block' });
  const page = await context.newPage();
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
  if (!direct) {
    await page.locator('#library-add-button').click();
    await page.locator('#open-import').click();
  }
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
  await page.locator('#deck-links').getByRole('link', { name: /My deck/ }).click();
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
  const active = await page.evaluate(() => JSON.parse(localStorage.getItem('myster.deck.library')).active);
  await page.goto(base + 'manage.html?deck=' + active);
  assert.equal(await page.locator('.song-row').count(), 150);
  const last = page.locator('.song-row').last();
  assert.equal(await last.locator('strong').textContent(), 'Song, 149');
  assert.equal(await last.locator('.song-text > small').first().textContent(), 'Björk · Solo artist');
  assert.equal(await last.locator('.year').textContent(), '1997');
  await page.locator('#library-add-button').click();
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
  await page.locator('#library-add-button').click();
  await page.locator('#open-import').click();
  await page.locator('#csv-file').setInputFiles(path.join(__dirname, '../decks/myster-starter.csv'));
  await page.locator('#review').waitFor();
  assert.equal(await page.locator('#import-name').inputValue(), 'myster-starter');
  assert.equal(await page.locator('#review-stats').textContent(), '21 ready');
  assert.equal(await page.evaluate(() => localStorage.getItem('myster.deck.library')), null);
});

test('local pairing separates exact IDs from conflicting and metadata-only suggestions', async () => {
  const { localPairs } = await import('../assets/pairing.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  const inputs = starterSongs.map(song => ({ ...song, youtubeId: '' }));
  assert.deepEqual(localPairs(inputs, starterSongs).map(row => row.selected), starterSongs.map(song => song.youtubeId));
  const [conflict] = localPairs(inputs, [...starterSongs, { ...starterSongs[0], youtubeId: 'abcdefghijk' }]);
  assert.equal(conflict.selected, '');
  assert.equal(conflict.choices.length, 2);
  const [different] = localPairs([{ ...inputs[0], spotifyUrl: inputs[1].spotifyUrl }], [starterSongs[0]]);
  assert.equal(different.selected, '');
  assert.deepEqual(different.choices, [starterSongs[0].youtubeId]);
  assert.equal(localPairs(starterSongs, starterSongs).length, 0);
});

test('Wikidata matching requires an explicit lookup and save, preserves existing videos and QRSong links', async t => {
  const page = await library(t);
  const entries = ['Known', 'New', 'By title', 'Live version', 'Another', 'Paired'].map((title, i) => ({
    title, artist: 'Artist', year: 1998,
    spotifyUrl: 'https://open.spotify.com/track/' + (i ? String(i).padStart(22, '0') : known),
    youtubeId: i === 5 ? 'abcdefghijk' : '',
  }));
  await page.evaluate(items => localStorage.setItem('myster.shared.deck', JSON.stringify(items)), entries);
  await page.reload();
  const requests = [];
  await page.route('https://query.wikidata.org/**', route => {
    const query = new URL(route.request().url()).searchParams.get('query');
    requests.push(query);
    const id = i => entries[i].spotifyUrl.split('/').pop();
    const bindings = query.includes('P2207') ? [
      { track: { value: id(1) }, video: { value: 'djV11Xbc914' } },
      { track: { value: id(3) }, video: { value: 'fJ9rUzIMcZQ' } },
      { track: { value: id(4) }, video: { value: 'invalid' } },
    ] : [
      { title: { value: 'By title' }, artist: { value: 'Artist' }, video: { value: 'lDK9QqIzhwk' } },
      { title: { value: 'Another' }, artist: { value: 'Different' }, video: { value: 'lDK9QqIzhwk' } },
    ];
    return route.fulfill({ json: { results: { bindings } } });
  });
  if (await page.locator('#deck-detail').isHidden()) await page.locator('#library-decks .deck-tile').filter({ has: page.getByText('My deck', { exact: true }) }).click();
  await page.locator('#pair').click();
  assert.equal(requests.length, 0);
  await page.locator('#lookup').click();
  await page.getByText('2 selected · 2 to review · 1 unmatched').waitFor();
  assert.equal(requests.length, 2);
  assert.ok(!requests[0].includes(known));
  assert.equal(await page.evaluate(() => localStorage.getItem('myster.deck.library')), null);
  await page.getByLabel('Video for By title').selectOption('lDK9QqIzhwk');
  await page.getByLabel('YouTube link for Another').fill('https://youtu.be/bx1Bh8ZvH84');
  await page.locator('#apply-pairs').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('myster.deck.library')).decks[0].cards);
  assert.deepEqual(saved.map(card => card.youtubeId), ['dQw4w9WgXcQ', 'djV11Xbc914', 'lDK9QqIzhwk', '', 'bx1Bh8ZvH84', 'abcdefghijk']);
  assert.deepEqual(saved.map(card => card.spotifyUrl), entries.map(card => card.spotifyUrl));
  assert.equal(await page.locator('.qr-source').count(), 6);
});

test('PIN protects edits across tabs, reloads and QR editor entry while play and deck switching stay available', async t => {
  const page = await library(t);
  await page.keyboard.press('Escape');
  await page.locator('#library-add-button').click();
  await page.locator('#new-deck').click();
  await page.locator('#deck-name').fill('Guest deck');
  await page.locator('#save-deck').click();
  const second = await page.context().newPage();
  await second.route('**/*', route => {
    const file = new URL(route.request().url()).pathname;
    return route.fulfill({ path: path.join(__dirname, '..', file), ...(file.endsWith('.mjs') ? {contentType:'text/javascript'} : {}) });
  });
  await second.goto(base + 'manage.html?deck=default');
  await second.locator('#new-card').click();
  await page.locator('#pin-button').click();
  const pin = '504196';
  await page.locator('#pin').fill(pin);
  await page.locator('#pin-confirm').fill(pin);
  await page.locator('#pin-submit').click();
  await page.locator('#pin-button').getByText('Unlock edits', { exact: true }).waitFor({ state: 'attached' });
  await second.locator('#pin-button').getByText('Unlock edits', { exact: true }).waitFor({ state: 'attached' });
  assert.equal(await second.locator('#editor').isVisible(), false);
  assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes(pin));
  await page.goto(base + 'manage.html?deck=default');
  assert.ok(await page.locator('#new-card').isDisabled());
  await page.locator('#active-deck').selectOption('default');
  await page.locator('#deck-tools').click();
  for (const id of ['rename-deck', 'delete-deck', 'duplicate-deck']) assert.ok(await page.locator('#' + id).isDisabled());
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#play-deck').isVisible());
  const result = await page.evaluate(async () => {
    const { getLibrary, saveLibrary } = await import('/assets/cards.mjs');
    const library = getLibrary();
    library.decks[0].cards.pop();
    try { saveLibrary(library); } catch (error) { return error.message; }
  });
  assert.match(result, /Unlock/);
  await page.goto(base + 'manage.html?qr=https%3A%2F%2Fexample.com%2Ftest');
  await page.locator('#pin').fill('111111');
  await page.locator('#pin-submit').click();
  await page.getByText('Incorrect PIN.').waitFor();
  assert.ok(await page.locator('#editor').isHidden());
  await page.locator('#pin').fill(pin);
  await page.locator('#pin-submit').click();
  await page.locator('#editor').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#new-card').isEnabled());
  assert.ok(await second.locator('#new-card').isDisabled());
  await page.locator('#pin-button').click();
  await page.locator('#pin-button').getByText('Unlock edits', { exact: true }).waitFor({ state: 'attached' });
  assert.ok(await page.locator('#new-card').isDisabled());
});

test('partial matches can be saved when the next lookup is rate limited', async t => {
  const page = await library(t);
  const entries = ['First', 'Second'].map((title, i) => ({
    title, artist: 'Artist', year: 1998,
    spotifyUrl: 'https://open.spotify.com/track/' + String(i).padStart(22, '0'),
  }));
  await page.evaluate(items => localStorage.setItem('myster.shared.deck', JSON.stringify(items)), entries);
  await page.reload();
  await page.route('https://query.wikidata.org/**', route => {
    if (!route.request().url().includes('P2207')) return route.fulfill({ status: 429 });
    const bindings = [{ track: { value: '0'.repeat(22) }, video: { value: 'djV11Xbc914' } }];
    return route.fulfill({ json: { results: { bindings } } });
  });
  if (await page.locator('#deck-detail').isHidden()) await page.locator('#library-decks .deck-tile').filter({ has: page.getByText('My deck', { exact: true }) }).click();
  await page.locator('#pair').click();
  await page.locator('#lookup').click();
  await page.getByText(/Wikidata is busy/).waitFor();
  await page.locator('#apply-pairs').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('myster.deck.library')).decks[0].cards);
  assert.equal(saved[0].youtubeId, 'djV11Xbc914');
  assert.ok(!saved[1].youtubeId);
});

test('idle edits lock again and removal requires the PIN', async t => {
  const page = await library(t);
  await page.clock.install();
  await page.evaluate(async () => (await import('/assets/library-lock.mjs')).setPin('612345'));
  await page.reload();
  const unlock = async () => {
    await page.locator('#pin-button').click();
    await page.locator('#pin').fill('612345');
    await page.locator('#pin-submit').click();
    await page.locator('#pin-button').getByText('Lock edits', { exact: true }).waitFor({ state: 'attached' });
  };
  await unlock();
  await page.clock.fastForward(301000);
  await page.locator('#pin-button').getByText('Unlock edits', { exact: true }).waitFor({ state: 'attached' });
  await unlock();
  await page.locator('#library-decks .deck-tile').filter({ has: page.getByText('My deck', { exact: true }) }).click();
  await page.locator('#deck-tools').click();
  await page.locator('#remove-pin').click();
  await page.locator('#pin').fill('111111');
  await page.locator('#pin-submit').click();
  await page.getByText('Incorrect PIN.').waitFor();
  await page.locator('#pin').fill('612345');
  await page.locator('#pin-submit').click();
  await page.locator('#pin-button').getByText('Set edit PIN', { exact: true }).waitFor({ state: 'attached' });
  await page.reload();
  assert.ok(await page.locator('#new-card').isEnabled());
});
