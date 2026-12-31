const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const card = (index, year = 1990 + index) => ({
  title: 'Track ' + index, artist: 'Test artist ' + index, year,
  spotifyUrl: 'https://open.spotify.com/track/' + String(index).padStart(22, '0'),
  youtubeId: String(index).padStart(11, '0'),
});
const first = { id: 'first', name: 'First pack', cards: [card(1), card(2)] };
const second = { id: 'second', name: 'Second pack', cards: [card(2), card(3)] };
const third = { id: 'third', name: 'Third pack', cards: [card(4)] };

test('a pool collapses bridge aliases across providers without removing distinct versions', async () => {
  const { playableMix } = await import('../assets/deck-mix.mjs');
  const original = { ...card(1), spotifyUrl: '' };
  const differentSource = { ...card(2), youtubeId: '' };
  const bridge = { ...differentSource, youtubeId: original.youtubeId };
  const cover = { ...card(3), title: original.title };
  const decks = [{ cards: [original, differentSource, bridge, cover] }];
  assert.deepEqual(playableMix(decks, 'youtube'), [original, cover]);
  assert.deepEqual(playableMix(decks, 'qrsong'), [differentSource, cover]);
});

test('room creation and replay shuffle the full pool beyond 300 songs', async () => {
  const { createGame, seatPlayer, act } = await import('../server/game.mjs');
  for (const provider of ['qrsong', 'youtube']) {
    const cards = Array.from({ length: 450 }, (_, index) => card(index + 1, 1990 + index % 30));
    cards.push(cards[400]);
    const game = createGame({ cards, provider, seconds: 45, target: 8, uniqueStarters: true });
    seatPlayer(game, 'One');
    seatPlayer(game, 'Two');
    act(game, { action: 'start', key: game.host, phase: 'lobby', round: 0 }, 0);
    assert.equal(game.songs.length, 448);
    const payloads = game.songs.map(song => song.payload);
    assert.equal(new Set(payloads).size, payloads.length);
    assert.ok(game.songs.some(song => song.title === 'Track 450') ||
      game.players.some(player => player.timeline[0].title === 'Track 450'));
    game.phase = 'finished';
    act(game, { action: 'again', key: game.host, phase: 'finished', round: game.round }, 0);
    assert.notEqual(game.songs[0].payload, payloads[0]);
  }
});

test('Live Deck, both QR modes and printing use the same selected unique pool', async t => {
  const { startServer } = await import('../server/local.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block' });
  await page.goto(origin + '/deck.html');
  await page.evaluate(decks => {
    localStorage.setItem('myster.deck.library', JSON.stringify({ active: decks[0].id, decks }));
  }, [first, second, third]);
  await page.addInitScript(() => { Math.random = () => 0; });
  const choose = async () => {
    await page.locator('#choose-deck-grid').click();
    const dialog = page.getByRole('dialog', { name: 'Choose decks' });
    assert.deepEqual(await dialog.locator('.deck-group > summary').allTextContents(), ['Basic decks', 'My decks']);
    await dialog.getByRole('button', { name: 'Second pack' }).click();
    await dialog.getByRole('button', { name: 'Third pack' }).click();
    await dialog.getByRole('button', { name: 'Use selected decks' }).click();
    assert.deepEqual(await page.locator('#deck-selection li').allTextContents(), [first.name, second.name, third.name]);
  };

  await page.goto(origin + '/youtube.html');
  await choose();
  await page.getByText('Song 1 of 4').waitFor();
  const order = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('myster.live.order.first+second+third')));
  const live = await order();
  assert.deepEqual(live.ids.map(Number), [2, 3, 4, 1]);
  await page.locator('#next-song').click();
  await page.reload();
  await page.getByText('Song 2 of 4').waitFor();
  await page.locator('#next-song').click();
  await page.locator('#next-song').click();
  assert.ok(await page.locator('#next-song').isDisabled());
  await page.locator('#shuffle-live').click();
  assert.notEqual((await order()).ids[0], live.ids[0]);

  await page.goto(origin + '/deck.html');
  await choose();
  for (const provider of ['qrsong', 'youtube']) {
    await page.locator('#deck-mode').selectOption(provider);
    await page.getByText('Card 1 of 4').waitFor();
    const titles = [];
    for (let i = 0; i < 4; i++) {
      await page.locator('#reveal').click();
      titles.push(await page.locator('#song').textContent());
      await page.locator('#next').click();
    }
    assert.deepEqual(titles, ['Track 2', 'Track 3', 'Track 4', 'Track 1']);
    await page.locator('#shuffle').click();
    await page.locator('#reveal').click();
    assert.notEqual(await page.locator('#song').textContent(), titles[0]);
  }

  await page.goto(origin + '/print.html');
  await choose();
  await page.getByRole('button', { name: 'Select cards · 4' }).click();
  assert.equal(await page.locator('#print-selection input').count(), 4);
});

test('TV setup and practice submit all selected decks for the chosen provider', async t => {
  const { startServer } = await import('../server/local.mjs');
  const server = startServer(Date.now, { testing: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  for (const [provider, practice] of [['youtube', false], ['qrsong', false], ['qrsong', true]]) {
    const page = await browser.newPage({ viewport: { width: 393, height: 851 }, serviceWorkers: 'block' });
    await page.addInitScript(decks => {
      localStorage.setItem('myster.deck.library', JSON.stringify({ active: decks[0].id, decks }));
    }, [first, second, third]);
    await page.goto(origin + '/room.html' + (practice ? '?practice=1' : ''));
    if (!practice) await page.locator('#provider').selectOption(provider);
    await page.locator('#choose-decks').click();
    await page.getByLabel('Party mix', { exact: true }).uncheck();
    for (const name of ['First pack', 'Second pack', 'Third pack']) {
      await page.locator('#deck-search').fill(name);
      await page.getByLabel(name, { exact: true }).check();
    }
    await page.getByText('4 unique songs · 3 decks').waitFor();
    const response = page.waitForResponse(response => response.url() === origin + '/api/room' &&
      response.request().postDataJSON().action === 'create');
    await page.locator('#create').click();
    const create = await response;
    const input = create.request().postDataJSON();
    assert.deepEqual(input.cards.map(track => track.title), ['Track 1', 'Track 2', 'Track 3', 'Track 4']);
    assert.equal(input.provider ?? 'qrsong', provider);
    assert.equal(input.practice, practice);
    assert.ok(create.ok(), await create.text());
    await page.close();
  }
});
