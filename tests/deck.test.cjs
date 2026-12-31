const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

test('QRSong uses Spotify tracks or supported provider card codes', async () => {
  const { cardPayload } = await import('../assets/cards.mjs');
  const spotify = 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT';
  const provider = 'https://api.qrsong.io/qr2/19005/1771';
  const youtube = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  assert.equal(cardPayload({ qrPayload: provider }, 'qrsong'), provider);
  assert.equal(cardPayload({ qrPayload: spotify + '?si=abc' }, 'qrsong'), spotify);
  assert.equal(cardPayload({ spotifyUrl: spotify, qrPayload: provider }, 'qrsong'), spotify);
  assert.equal(cardPayload({ spotifyUrl: spotify, qrPayload: youtube }, 'qrsong'), spotify);
  for (const qrPayload of [youtube, 'https://youtu.be/dQw4w9WgXcQ', 'https://music.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://example.com/song', provider + '?redirect=' + youtube]) {
    assert.equal(cardPayload({ qrPayload }, 'qrsong'), '');
  }
  assert.equal(cardPayload({ youtubeId: 'dQw4w9WgXcQ' }, 'qrsong'), '');
  assert.equal(cardPayload({ youtubeId: 'dQw4w9WgXcQ' }, 'youtube'), youtube);
});

test('the starter CSV matches the in-app deck and includes both playback sources', async () => {
  const { readFile } = require('node:fs/promises');
  const { normalizeCard, cardPayload } = await import('../assets/cards.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  const { parse } = require('../assets/vendor/papaparse.js');
  const csv = await readFile(path.join(__dirname, '../decks/myster-starter.csv'), 'utf8');
  const parsed = parse(csv, { header: true, skipEmptyLines: true });
  assert.deepEqual(parsed.errors, []);
  const cards = parsed.data.map(normalizeCard);
  assert.deepEqual(cards, starterSongs.map(normalizeCard));
  assert.equal(cards.length, 21);
  assert.equal(new Set(cards.map(card => card.spotifyUrl)).size, cards.length);
  assert.ok(cards.every(card => cardPayload(card, 'qrsong') === card.spotifyUrl && card.youtubeId));
});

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
  await page.getByText('Card 1 of 3').waitFor();
  await page.goto(url + '?mode=qrsong');
  await page.locator('#qr svg').waitFor();
  assert.equal(await page.getByLabel('Playback mode').inputValue(), 'qrsong');
  await page.addScriptTag({ path: path.join(__dirname, '../assets/vendor/jsqr.min.js') });
  const decoded = await page.locator('#qr svg').evaluate(async svg => {
    const image = new Image();
    image.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 480;
    const context = canvas.getContext('2d');
    context.fillStyle = 'white';
    context.fillRect(0, 0, 480, 480);
    context.drawImage(image, 0, 0, 480, 480);
    const pixels = context.getImageData(0, 0, 480, 480);
    return window.jsQR(pixels.data, 480, 480)?.data;
  });
  const { sampleCards, cardPayload } = await import('../assets/cards.mjs');
  const drawn = sampleCards.find(card => cardPayload(card, 'qrsong') === decoded);
  assert.ok(drawn);
  await page.getByRole('button', { name: 'Reveal' }).click();
  assert.equal(await page.locator('#song').textContent(), drawn.title);
  await page.reload();
  await page.getByRole('heading', { name: drawn.title }).waitFor();
  await page.getByRole('button', { name: 'Show QR again' }).click();
  await page.locator('#qr svg').waitFor();
  const next = page.getByRole('button', { name: 'Next card' });
  while (await next.isEnabled()) await next.click();
  await page.getByText('Deck complete.').waitFor();
  await page.getByRole('button', { name: 'Shuffle and restart' }).click();
  await page.getByText(/^Card 1 of /).waitFor();
  assert.deepEqual(errors, []);
});

test('CSV import is atomic and exports the edited deck', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.route('https://myster.test/**', route => {
    const file = new URL(route.request().url()).pathname;
    const type = /\.m?js$/.test(file) ? { contentType: 'text/javascript' } : {};
    return route.fulfill({ path: path.join(__dirname, '..', file), ...type });
  });
  await page.goto('https://myster.test/manage.html?deck=default');
  assert.equal(await page.locator('#scan-file').count(), 0);
  const picker = page.locator('#csv-file');
  const importCsv = async data => {
    await picker.setInputFiles({ name: 'deck.csv', mimeType: 'text/csv', buffer: Buffer.from(data) });
    await page.locator('#review').waitFor();
  };
  const header = 'title,artist,year,spotifyUrl,qrPayload,youtubeId,edition\n';
  const record = '"Title, with comma",Artist,2002,,https://example.com/song,jNQXAC9IVRw,Test';
  await page.locator('#library-add-button').click();
  await page.locator('#open-import').click();
  await importCsv(header + record + '\nBroken,Artist,garbage,,,,');
  assert.match(await page.locator('#review-stats').textContent(), /1 invalid/);
  assert.ok(await page.locator('#import-csv').isDisabled());
  assert.equal(await page.locator('.song-row').count(), 5);
  await page.locator('#pick-again').click();
  await importCsv(header + record);
  await page.locator('#destination').selectOption('append');
  await page.locator('#import-csv').click();
  await page.getByText('Imported 1 song.').waitFor();
  await page.locator('.song-row').filter({ hasText: 'Title, with comma' }).getByRole('button', { name: /^Edit/ }).click();
  assert.equal(await page.getByRole('textbox', { name: 'Title', exact: true }).inputValue(), 'Title, with comma');
  await page.getByLabel('Original year').fill('1999');
  await page.getByRole('button', { name: 'Save card' }).click();
  await page.getByText('Card saved.').waitFor();
  await page.locator('#deck-tools').click();
  const exportEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const exported = await exportEvent;
  assert.equal(exported.suggestedFilename(), 'myster-deck.csv');
  const csv = await require('node:fs/promises').readFile(await exported.path(), 'utf8');
  assert.match(csv, /"Title, with comma",Artist,1999/);
  const row = page.locator('.song-row').filter({ hasText: 'Title, with comma' });
  await row.getByRole('button', { name: /^Delete/ }).click();
  await page.getByRole('dialog', { name: 'Delete this track?' }).getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await row.count(), 1);
  await page.goto('https://myster.test/deck.html');
  await page.getByText('Card 1 of 4').waitFor();
  await page.getByLabel('Playback mode').selectOption('qrsong');
  await page.getByText('Card 1 of 3').waitFor();
  await page.goto('https://myster.test/print.html');
  await page.locator('.print-card svg').nth(2).waitFor();
  assert.equal(await page.locator('.print-card svg').count(), 3);
  await page.goto('https://myster.test/manage.html?deck=default');
  await row.getByRole('button', { name: /^Delete/ }).click();
  await page.getByRole('button', { name: 'Delete track', exact: true }).click();
  await page.getByText('Card deleted.').waitFor();
  await page.reload();
  assert.equal(await row.count(), 0);
});

test('PWA works offline and print preview mirrors the answer columns', async t => {
  const { spawn } = require('node:child_process');
  const { once } = require('node:events');
  const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'], {
    cwd: path.join(__dirname, '..'),
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  t.after(() => server.kill());
  const [line] = await once(server.stdout, 'data');
  const port = /port (\d+)/.exec(line.toString())[1];
  const base = 'http://127.0.0.1:' + port;
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(base + '/deck.html');
  await page.locator('#qr svg').waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto(base + '/manage.html?deck=default');
  await page.locator('.song-row').first().waitFor();
  await page.locator('#play-deck').click();
  await page.locator('#qr svg').waitFor();
  await page.goto(base + '/deck.html');
  await page.reload();
  await page.locator('#qr svg').waitFor();
  await page.goto(base + '/print.html');
  await page.getByRole('button', { name: 'Print', exact: true }).waitFor();
  assert.equal(await page.locator('.print-card svg').count(), 3);
  const back = page.getByRole('region', { name: 'Answer side' }).locator('.print-card');
  assert.match(await back.nth(2).textContent(), /Let It Be/);
  assert.match(await back.nth(0).textContent(), /Never Gonna Give You Up/);
  await page.emulateMedia({ media: 'print' });
  const frontGuides = page.getByRole('region', { name: 'QR side' }).locator('.print-guides');
  const backGuides = page.getByRole('region', { name: 'Answer side' }).locator('.print-guides');
  assert.equal(await frontGuides.locator('.print-cut-lines').isVisible(), true);
  assert.equal(await backGuides.isVisible(), true);
  assert.equal(await backGuides.locator('.print-cut-lines').isVisible(), false);
  const firstBack = back.first();
  const firstFront = page.getByRole('region', { name: 'QR side' }).locator('.print-card').first();
  const origin = await firstBack.boundingBox();
  const frontOrigin = await firstFront.boundingBox();
  await page.emulateMedia({ media: 'screen' });
  await page.getByText('Adjust answer-side alignment', { exact: true }).click();
  await page.getByLabel('Horizontal (mm)').fill('2');
  await page.getByLabel('Vertical (mm)').fill('-1');
  await page.emulateMedia({ media: 'print' });
  const shifted = await firstBack.boundingBox();
  const front = await firstFront.boundingBox();
  assert.ok(Math.abs((shifted.x - origin.x - (front.x - frontOrigin.x)) * 25.4 / 96 - 2) < .02);
  assert.ok(Math.abs((shifted.y - origin.y - (front.y - frontOrigin.y)) * 25.4 / 96 + 1) < .02);
});

test('home, QR and playback cards stay square on small and wide screens', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.host !== 'myster.test') return route.abort();
    const file = url.pathname;
    const type = file.endsWith('.mjs') ? { contentType: 'text/javascript' } : {};
    return route.fulfill({ path: path.join(__dirname, '..', file), ...type });
  });
  for (const width of [320, 393, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    for (const name of ['index', 'deck', 'youtube']) {
      await page.goto('https://myster.test/' + name + '.html');
      const cards = page.locator('.card:visible');
      await cards.first().waitFor();
      for (const card of await cards.all()) {
        const box = await card.boundingBox();
        assert.ok(Math.abs(box.width - box.height) < 1, name + ' at ' + width);
      }
      if (name === 'index') {
        assert.equal(await cards.count(), 3);
        for (const [href, action] of [
          ['scan.html', 'Scan to play'],
          ['youtube.html', 'Live deck'],
          ['deck.html', 'QR cards to scan'],
        ]) {
          const card = page.locator('.choose a[href="' + href + '"]');
          assert.ok(await card.getByRole('heading', { name: action }).isVisible());
          assert.ok(await card.locator('svg[aria-hidden="true"]').isVisible());
          assert.ok(await card.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
        }
      }
      if (name === 'deck') {
        await page.locator('#reveal').click();
        const box = await cards.first().boundingBox();
        assert.ok(Math.abs(box.width - box.height) < 1);
      }
    }
  }
});

test('named decks migrate local cards, isolate progress and round-trip a backup', async t => {
  const executablePath = process.env.MYSTER_CHROME_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'myster.test') return route.abort();
    const type = url.pathname.endsWith('.mjs') ? { contentType: 'text/javascript' } : {};
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname), ...type });
  });
  const base = 'https://myster.test/';
  await page.goto(base + 'manage.html?deck=default');
  await page.evaluate(() => localStorage.setItem('myster.shared.deck', JSON.stringify([
    { title: 'Legacy track', artist: 'Legacy artist', year: 1985, youtubeId: 'dQw4w9WgXcQ' }
  ])));
  await page.goto(base + 'manage.html?deck=default');
  await page.locator('.song-row').filter({ hasText: 'Legacy track' }).getByRole('button', { name: /^Edit/ }).click();
  assert.equal(await page.getByLabel('Title', { exact: true }).inputValue(), 'Legacy track');

  await page.locator('#editor [data-close]').click();
  assert.equal(await page.locator('#starter-deck').count(), 0);
  await page.locator('#library-add-button').click();
  await page.locator('#open-import').click();
  await page.locator('#csv-file').setInputFiles(path.join(__dirname, '../decks/myster-starter.csv'));
  await page.locator('#import-csv').click();
  assert.equal(await page.locator('.song-row').count(), 21);
  await page.locator('#deck-tools').click();
  await page.locator('#rename-deck').click();
  await page.locator('#deck-name').fill('Party');
  await page.locator('#save-deck').click();
  await page.locator('#deck-tools').click();
  await page.locator('#duplicate-deck').click();
  assert.equal(await page.locator('#deck-title').textContent(), 'Party copy');
  await page.getByLabel('Find cards').fill('Wonderwall');
  assert.equal(await page.locator('.song-row').count(), 1);

  await page.locator('#library-settings-button').click();
  await page.locator('#backup').click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();
  const backup = await (await downloadPromise).path();
  await page.locator('#library-settings-button').click();
  await page.locator('#backup').click();
  await page.locator('#backup-file').setInputFiles(backup);
  await page.getByText('Restore as copies', { exact: true }).click();
  await page.getByText('Restored 3 decks as copies.').waitFor();
  assert.equal(await page.locator('#active-deck option:not([value^=base-])').count(), 6);

  const useOnly = async name => {
    await page.getByRole('button', { name: 'Choose decks' }).click();
    const chooser = page.getByRole('dialog', { name: 'Choose decks' });
    for (const current of await page.locator('#deck-selection li').allTextContents()) {
      if (current !== name) await chooser.getByRole('button', { name: current, exact: true }).click();
    }
    const deck = chooser.getByRole('button', { name, exact: true });
    if (await deck.getAttribute('aria-pressed') === 'false') await deck.click();
    await chooser.getByRole('button', { name: 'Use selected decks' }).click();
  };
  await page.goto(base + 'deck.html');
  await useOnly('Party');
  await page.getByRole('button', { name: 'Next card' }).click();
  await page.getByText('Card 2 of 21').waitFor();
  await useOnly('My deck');
  await page.getByText('Card 1 of 1').waitFor();
  await useOnly('Party');
  await page.getByText('Card 2 of 21').waitFor();

  await page.goto(base + 'youtube.html');
  await useOnly('My deck');
  await page.getByText('Song 1 of 1').waitFor();
  assert.ok(await page.locator('#next-song').isDisabled());
  assert.equal(await page.url(), base + 'youtube.html?deck=default');
  await page.goto(base + 'print.html');
  await page.getByLabel('QR type').selectOption('youtube');
  await page.locator('.print-card svg').first().waitFor();
  assert.equal(await page.locator('.print-card svg').count(), 1);
  assert.match(await page.getByRole('region', { name: 'Answer side' }).textContent(), /Legacy track/);
  await page.locator('#choose-print-cards').click();
  await page.getByRole('button', { name: 'Clear shown' }).click();
  await page.getByRole('button', { name: 'Apply selection' }).click();
  assert.equal(await page.getByRole('button', { name: 'Print', exact: true }).isDisabled(), true);
});

test('Duplicate review distinguishes the same recording, another version and a possible cover', async () => {
  const { duplicateFlags, playableMix } = await import('../assets/deck-mix.mjs');
  const { starterSongs: tracks } = await import('../assets/starter.mjs');
  const original = { ...tracks[0], title: 'Hallelujah', artist: 'Leonard Cohen', year: 1984 };
  const alias = { ...original, spotifyUrl: '', qrPayload: original.spotifyUrl, year: 2024 };
  const remaster = { ...tracks[1], title: 'Hallelujah - 2014 Remaster', artist: 'Leonard Cohen', year: 2014 };
  const cover = { ...tracks[2], title: 'Hallelujah', artist: 'Jeff Buckley', year: 1994 };
  assert.deepEqual(duplicateFlags([alias, remaster, cover], [original], { earlierOnly: true }).map(flag => flag.type),
    ['exact', 'version', 'cover']);
  assert.deepEqual(playableMix([{ cards: [original] }, { cards: [alias, remaster, cover] }], 'qrsong'),
    [original, remaster, cover]);
});

test('Catalog covers every requested base year and all specialist decks use valid Spotify URLs', async () => {
  const { readFile } = require('node:fs/promises');
  const { normalizeLibrary, cardPayload } = await import('../assets/cards.mjs');
  const raw = JSON.parse(await readFile(path.join(__dirname, '../decks/myster-base-decks.json')));
  const { decks } = normalizeLibrary(raw);
  assert.equal(decks.length, 21);
  const classical = decks.filter(d => d.id.startsWith('base-classical-'));
  assert.equal(classical.length, 5);
  assert.equal(classical[0].cards.length, 150);
  assert.ok(classical.every(d => d.cards.every(c => c.year < 2020)));

  for (const [id, first, min, max] of [['base-intl', 1950, 2, 5], ['base-hungary', 1970, 1, 2]]) {
    const deck = decks.find(d => d.id === id);
    for (let year = first; year <= 2026; year++) {
      const count = deck.cards.filter(c => c.year === year).length;
      assert.ok(count >= min && count <= max, id + ' ' + year + ' count ' + count);
    }
  }
  for (const deck of decks) {
    assert.equal(new Set(deck.cards.map(c => c.spotifyUrl)).size, deck.cards.length, deck.id);
    if (!deck.id.startsWith('base-classical-') && !['base-intl', 'base-hungary', 'base-christmas'].includes(deck.id)) assert.ok(deck.cards.length >= 50 && deck.cards.length <= 100, deck.id);
    assert.ok(deck.cards.every(c => c.spotifyUrl && cardPayload(c, 'qrsong') === c.spotifyUrl &&
      (!c.youtubeId || /^[\w-]{11}$/.test(c.youtubeId))));
  }
  const beats = decks.find(d => d.id === 'base-edm').cards;
  assert.ok(beats.every(c => c.year >= 2000 && c.year <= 2026));
  assert.ok(beats.some(c => c.year === 2000));
  assert.ok(beats.some(c => c.year === 2026));
  for (const name of ['Skrillex', 'Timmy Trumpet', 'HUGEL']) assert.ok(beats.some(c => c.artist.includes(name)), name);
});

test('Phone deck library adds selected base packs, then makes a combined QR deck', async t => {
  const { startServer } = await import('../server/local.mjs');
  const { playableMix } = await import('../assets/deck-mix.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 851 } });
  await page.goto(origin + '/manage.html');
  await page.locator('#library-add-button').click();
  await page.getByRole('button', { name: 'Browse base decks' }).click();
  for (const id of ['base-intl', 'base-intl-00s']) await page.locator('#base-deck-options input[value="' + id + '"]').check();
  await page.getByRole('button', { name: 'Add selected decks' }).click();
  await page.getByText('Added 2 base decks.').waitFor();
  const decks = await page.evaluate(() => JSON.parse(localStorage.getItem('myster.deck.library')).decks);
  assert.equal(decks.length, 3);
  await page.locator('#play-deck').click();
  await page.getByRole('button', { name: 'Choose decks' }).click();
  const chooser = page.getByRole('dialog', { name: 'Choose decks' });
  await chooser.getByRole('button', { name: decks[2].name, exact: true }).click();
  await chooser.getByRole('button', { name: 'Use selected decks' }).click();
  assert.deepEqual(await page.locator('#deck-selection li').allTextContents(), decks.slice(1).map(deck => deck.name));
  const count = playableMix(decks.slice(1), 'qrsong').length;
  assert.ok(count < decks[1].cards.length + decks[2].cards.length);
  await page.getByText('Card 1 of ' + count).waitFor();
  await page.reload();
  await page.getByText('Card 1 of ' + count).waitFor();
});

test('basic and lone personal cards share geometry, badges and aligned actions', async t => {
  const { startServer } = await import('../server/local.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.goto('http://127.0.0.1:' + server.address().port + '/manage.html');
  const cards = page.locator('.library-deck');
  await cards.nth(21).waitFor();
  for (const width of [320, 393, 620, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await cards.evaluateAll(rows => rows.map(row => {
      const box = row.getBoundingClientRect();
      const art = row.querySelector('.deck-symbol').getBoundingClientRect();
      const actions = row.querySelector('.deck-quickstart').getBoundingClientRect();
      return [box.width, box.height, art.width, art.height, actions.top - box.top].map(Math.round);
    }));
    for (const size of dimensions) {
      assert.equal(size[2], size[3]);
      assert.ok(size.every((n, i) => Math.abs(n - dimensions[0][i]) <= 1), width + 'px ' + size + ' vs ' + dimensions[0]);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (process.env.MYSTER_AUDIT_DIR) await page.screenshot({path: process.env.MYSTER_AUDIT_DIR + '/' + width + '.png'});
  }
  const badge = cards.first().locator('.deck-count');
  await badge.hover();
  assert.match(await badge.evaluate(el => getComputedStyle(el, '::after').content), /YouTube links.*QRSong/);
  await page.locator('#library-search').fill('My deck');
  assert.equal(await page.locator('.library-deck:visible').count(), 1);
  assert.ok((await cards.last().boundingBox()).width < 500);
});

test('Live deck includes basic decks from the first chooser and keeps its footer clear', async t => {
  const { startServer } = await import('../server/local.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, serviceWorkers: 'block' });
  await page.goto('http://127.0.0.1:' + server.address().port + '/youtube.html');
  await page.locator('#choose-deck-grid').click();
  const dialog = page.locator('.deck-grid-sheet');
  const include = dialog.getByRole('button', { name: /Hungarian classics/ });
  await include.waitFor();
  const list = await dialog.locator(':scope > div').boundingBox();
  const footer = await dialog.getByRole('button', { name: 'Use selected decks' }).boundingBox();
  assert.ok(list.y + list.height <= footer.y);
  await include.click();
  await dialog.getByRole('button', { name: 'Use selected decks' }).click();
  await page.locator('#deck-selection li').filter({ hasText: /Hungarian classics/ }).waitFor();
  const { playableMix } = await import('../assets/deck-mix.mjs');
  const { getLibrary } = await import('../assets/cards.mjs');
  const basic = require('../decks/myster-base-decks.json').decks.find(d => d.id === 'base-hungary');
  const count = playableMix([...getLibrary().decks, basic], 'youtube').length;
  assert.ok(count > 3);
  assert.equal(await page.locator('#song-count').textContent(), 'Song 1 of ' + count);
});

test('editor copies or moves tracks without losing metadata and protects library edits', async t => {
  const { startServer } = await import('../server/local.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 850 }, serviceWorkers: 'block' });
  const base = 'http://127.0.0.1:' + server.address().port;
  const { normalizeCard } = await import('../assets/cards.mjs');
  const track = normalizeCard({
    title: 'Transfer fixture', artist: 'The Fixture Band', year: 1990,
    spotifyUrl: 'https://open.spotify.com/track/ABCDEFGHIJKLMNOPQRSTUV',
    youtubeId: 'Fixture0001', youtubeIntro: 'clean', artistType: 'group',
    featuredArtists: 'Guest', edition: 'Album version', qrPayload: 'https://example.com/cards/transfer',
  });
  const moving = normalizeCard({ ...track, title: 'Move fixture', year: 1991,
    spotifyUrl: 'https://open.spotify.com/track/ABCDEFGHIJKLMNOPQRSTUW', youtubeId: 'Fixture0002',
    qrPayload: 'https://example.com/cards/move' });
  await page.goto(base + '/manage.html');
  await page.evaluate(async ({ cards }) => {
    const { saveLibrary } = await import('/assets/cards.mjs');
    saveLibrary({ active: 'source', hiddenBasics: ['base-rap'], decks: [
      { id: 'source', name: 'Source', cards },
      { id: 'destination', name: 'Destination', cards: [] },
    ] });
  }, { cards: [track, moving] });
  await page.goto(base + '/manage.html?deck=source');
  await page.locator('#active-deck option[value="base-intl"]').waitFor({ state: 'attached' });
  const edit = title => page.getByRole('button', { name: 'Edit ' + title, exact: true }).click();
  const library = () => page.evaluate(async () => (await import('/assets/cards.mjs')).getLibrary());
  const transfer = page.getByRole('button', { name: 'Move or copy…', exact: true });
  const destination = page.getByLabel('Destination deck');
  await edit(track.title);
  await page.getByLabel('Title', { exact: true }).fill('Unsaved');
  await transfer.click();
  await page.getByText('Save your edits before moving or copying this track.').waitFor();
  await page.getByLabel('Title', { exact: true }).fill(track.title);
  await transfer.click();
  assert.deepEqual(await destination.locator('optgroup').evaluateAll(groups => groups.map(group => group.label)),
    ['Basic decks', 'My decks']);
  assert.equal(await destination.locator('option[value="source"]').count(), 0);
  assert.equal(await destination.locator('option[value="base-rap"]').count(), 0);
  await destination.selectOption('destination');
  await page.getByRole('button', { name: 'Copy track', exact: true }).click();
  await page.getByText('Copied to Destination.').waitFor();
  let saved = await library();
  assert.deepEqual(saved.decks.find(d => d.id === 'source').cards, [track, moving]);
  assert.deepEqual(saved.decks.find(d => d.id === 'destination').cards, [track]);
  await edit(track.title);
  await transfer.click();
  assert.ok(await destination.locator('option[value="destination"]').evaluate(option => option.disabled));
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('dialog', { name: 'Edit song' }).waitFor();
  await page.keyboard.press('Escape');

  await edit(moving.title);
  await transfer.click();
  await destination.selectOption('base-intl');
  await page.getByRole('button', { name: 'Move track', exact: true }).click();
  await page.getByText('Moved to International classics', { exact: false }).waitFor();
  saved = await library();
  assert.deepEqual(saved.decks.find(d => d.id === 'source').cards, [track]);
  assert.deepEqual(saved.decks.find(d => d.id === 'base-intl').cards.at(-1), moving);

  await page.getByLabel('Active deck').selectOption('base-hungary');
  const basic = require('../decks/myster-base-decks.json').decks.find(d => d.id === 'base-hungary');
  const original = normalizeCard(basic.cards[0]);
  await edit(original.title);
  await transfer.click();
  await destination.selectOption('destination');
  await page.getByRole('button', { name: 'Move track', exact: true }).click();
  await page.getByText('Moved to Destination.').waitFor();
  saved = await library();
  assert.equal(saved.decks.find(d => d.id === 'base-hungary').cards.length, basic.cards.length - 1);
  assert.deepEqual(saved.decks.find(d => d.id === 'destination').cards.at(-1), original);
  assert.deepEqual(saved.hiddenBasics, ['base-rap']);
  assert.equal(await page.locator('.library-collection').textContent(), 'Basic decks');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const myDeckLinks = page.locator('.drawer #deck-links a');
  assert.deepEqual(await myDeckLinks.evaluateAll(links => links.map(link => new URL(link.href).searchParams.get('deck'))),
    ['source', 'destination']);
  await page.getByRole('button', { name: 'Close menu' }).click();
  await page.getByRole('button', { name: 'All decks' }).click();
  const libraryOverview = page.locator('#library-decks');
  const basics = libraryOverview.locator('details').filter({ has: page.getByText('Basic decks', { exact: true }) });
  assert.ok(await basics.getByText(basic.name.split(' · ')[0], { exact: false }).first().isVisible());

  await libraryOverview.getByRole('button', { name: /Source/ }).first().click();
  await page.locator('#pin-button').click();
  await page.locator('#pin').fill('503724');
  await page.locator('#pin-confirm').fill('503724');
  await page.locator('#pin-submit').click();
  await page.getByText('Unlock edits', { exact: true }).waitFor();
  assert.ok(await page.getByRole('button', { name: 'Edit ' + track.title, exact: true }).isDisabled());
});
