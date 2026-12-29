const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function gameFor(required = ['title', 'artist']) {
  const rules = await import('../server/game.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  const game = rules.createGame({ cards: starterSongs, seconds: 30, target: 5, required });
  const send = (action, key, extra = {}) => rules.act(game, {
    phase: game.phase, round: game.round, reviewId: game.result?.id, key, action, ...extra,
  }, 100);
  const keys = ['Lena', 'Béla', 'Leo', 'June'].map(name => send('join', null, { name }));
  send('start', game.host);
  const view = i => rules.view(game, keys[i]);
  send('play', game.host);
  return { game, keys, send, view, advance: now => rules.advance(game, now) };
}

test('Only the active player can place. Equal years work, and a correct placement is protected', async () => {
  const { game, keys, send, view, advance } = await gameFor();
  game.songs[0].year = game.seed.year;
  assert.throws(() => send('place', keys[1], { slot: 0 }), /turn/);
  assert.throws(() => send('place', keys[0], { slot: -1 }), /gap/);
  send('preview', keys[0], { slot: 0 });
  const { view: snapshot } = await import('../server/game.mjs');
  assert.equal(snapshot(game, game.host).cursor, 0);
  assert.equal(view(0).choice, null);
  assert.throws(() => send('tip', keys[0]), /first/);
  send('place', keys[0], { slot: 1 });
  send('place', keys[0], { slot: 0 });
  assert.equal(view(0).choice, 0);
  advance(30099);
  assert.equal(view(1).phase, 'turn');
  assert.equal(view(1).song, undefined);
  assert.equal(view(1).payload, undefined);
  assert.equal(view(1).players[0].credits, 0);
  send('tip', keys[0], { answers: { artist: game.songs[0].artist } });
  assert.equal(view(0).phase, 'turn');
  send('place', keys[0], { slot: 1 });
  advance(30100);
  assert.equal(view(0).choice, 1);
  assert.throws(() => send('place', keys[0], { phase: 'turn', slot: 0 }), /changed/);
  assert.equal(view(1).phase, 'reveal');
  assert.equal(view(1).players[0].timeline.length, 2);
  assert.equal(view(1).players[0].credits, 1);
  assert.throws(() => send('steal', keys[1]), /steal/);
  send('next', game.host);
  assert.equal(view(1).turn, 1);
  assert.equal(view(1).payload, undefined);
});

test('First full answer beats a faster partial. Secret points only appear at the end and reset on replay', async () => {
  const { game, keys, send, view, advance } = await gameFor();
  game.players[1].credits = game.players[2].credits = 1;
  Object.assign(game.songs[0], { title: 'Csillag!', artist: 'Beyoncé feat. Jay-Z' });
  const full = { title: 'csillag', artist: 'Beyonce', year: String(game.songs[0].year) };
  game.seed.year = game.songs[0].year + 1;
  send('place', keys[0], { slot: 1 });
  send('quiet', keys[3], { answers: full });
  assert.throws(() => send('quiet', keys[1], { answers: full }), /without steals/);
  advance(30100);
  assert.equal(game.phase, 'steal');
  assert.throws(() => send('steal', keys[0], { answers: full }), /steal/);
  assert.throws(() => send('steal', keys[3], { answers: full }), /no steals/);
  assert.equal(view(3).dots, undefined);
  assert.equal(view(3).hits, undefined);
  assert.equal(view(0).players[3].timeline.length, 1);
  send('steal', keys[1], { answers: { title: 'Csillag' } });
  assert.throws(() => send('steal', keys[1], { answers: full }), /Already/);
  assert.throws(() => send('quiet', keys[1], { answers: full }), /without steals/);
  assert.equal(view(2).players[1].credits, 1);
  send('steal', keys[2], { answers: full });
  assert.equal(view(0).winner, 2);
  assert.equal(view(0).players[2].timeline.length, 2);
  assert.equal(view(0).dots, undefined);
  game.songs.length = 2;
  send('next', game.host);
  send('play', game.host);
  advance(50100);
  assert.equal(view(0).phase, 'steal');
  send('end-steals', game.host);
  assert.equal(view(0).phase, 'finished');
  assert.deepEqual(view(0).dots, [0, 0, 0, 1]);
  send('again', game.host);
  assert.ok(game.players.every(p => !p.credits && !p.dots && p.timeline.length === 1));
});

test('Earliest partial wins when the host ends steals, and single-field steals use first correct receipt', async () => {
  for (const required of [['artist', 'year'], ['title', 'year', 'artist'], ['year']]) {
    const { game, keys, send, view, advance } = await gameFor(required);
    game.players[2].credits = game.players[1].credits = 1;
    advance(30100);
    const answers = required.length === 1 ? { year: String(game.songs[0].year) } : { artist: game.songs[0].artist };
    send('steal', keys[2], { answers });
    if (required.length === 1) {
      assert.throws(() => send('steal', keys[1], { answers }), /steal/);
      assert.equal(view(1).players[1].credits, 1);
    } else {
      advance(300100);
      assert.equal(view(0).phase, 'steal');
      assert.equal(view(0).until, 0);
      assert.throws(() => send('end-steals', keys[3]), /host/);
      send('end-steals', game.host);
    }
    assert.equal(view(0).winner, required.length === 1 ? 2 : null);
    assert.equal(view(0).challenger, 2);
    assert.deepEqual(view(1).hits, Object.keys(answers));
    assert.equal(view(2).players[2].credits, 1);
    assert.throws(() => send('steal', keys[3], { answers }), /steal/);
  }
});

test('Private room API limits access, rejects replay and expires stale rooms', async t => {
  const { rooms } = await import('../server/api.mjs');
  const { starterSongs: cards } = await import('../assets/starter.mjs');
  let now = 0;
  const { request, stop } = rooms(() => now);
  t.after(stop);
  const options = { action: 'create', privacy: 'friends', cards, seconds: 60, target: 7, required: ['year'] };
  assert.throws(() => request({ ...options, seconds: 29 }), /seconds/);
  assert.throws(() => request({ ...options, required: [] }), /field/);
  assert.throws(() => request({ ...options, cards: cards.slice(0, 2).map(c => ({ ...c, spotifyUrl: '' })) }), /Spotify/);
  const { code, key } = request(options);
  const player = request({ action: 'join', name: 'Ada', code });
  assert.ok(!JSON.stringify(player).includes(key));
  assert.equal(request({ action: 'join', name: 'ada', code }).waiting, true);
  assert.throws(() => request({ action: 'close', code, key: player.key }), /host/);
  assert.throws(() => request({ action: 'state', code }), /session/);
  request({ action: 'join', name: 'Sam', code });
  const start = { action: 'start', code, key, phase: 'lobby', round: 0 };
  assert.throws(() => request({ ...start, key: player.key }), /host/);
  const cue = request(start);
  assert.match(cue.payload, /^https:\/\/open.spotify.com\/track\//);
  assert.throws(() => request(start), /changed/);
  request({ action: 'play', code, key, phase: 'cue', round: 1 });
  now = 60000;
  assert.throws(() => request({ action: 'place', code, key: player.key, phase: 'turn', round: 1, slot: 0 }), /changed/);
  now = 14400000;
  assert.throws(() => request({ action: 'state', code, key }), /expired/);
});

test('TV and three guest browsers play from an imported deck through the final reveal', async t => {
  const { startServer } = await import('../server/local.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  const cards = starterSongs.slice(0, 5);
  let time = 0;
  const server = startServer(() => time);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const errors = [];
  async function page(width, height) {
    const p = await browser.newPage({ viewport: { width, height } });
    p.setDefaultTimeout(6500);
    p.on('pageerror', error => errors.push(error.message));
    return p;
  }
  const tv = await page(1366, 768);
  await tv.goto(base + 'room.html');
  assert.equal(await tv.locator('#duration').inputValue(), '45');
  assert.equal(await tv.locator('#goal').inputValue(), '8');
  await tv.locator('#goal').fill('5');
  await tv.locator('#provider').selectOption('qrsong');
  assert.equal(await tv.locator('#steal-summary').textContent(), 'Artist and title or exact year · spend on win');
  await tv.locator('#steal-summary').click();
  assert.equal(await tv.locator('#spelling').inputValue(), 'relaxed');
  assert.equal(await tv.locator('#spending').inputValue(), 'win');
  assert.equal(await tv.locator('#steal-mode').inputValue(), 'sequential');
  assert.equal(await tv.locator('#card-rule').inputValue(), 'none');
  assert.equal(await tv.locator('#tip-rule').inputValue(), 'standard');
  assert.equal(await tv.locator('#skip-steal-approval').isChecked(), true);
  await tv.locator('#spelling').selectOption('strict');
  await tv.locator('#steal-rule').selectOption('custom');
  await tv.locator('[name=field][value=title]').uncheck();
  assert.equal(await tv.locator('#steal-summary').textContent(), 'Artist · spend on win');
  await tv.locator('[name=field][value=title]').check();
  await tv.locator('#steal-rule').selectOption('standard');
  await tv.locator('#close-steal-options').click();
  await tv.getByRole('button', { name: 'Choose decks' }).click();
  await tv.locator('#music-grid > details > summary').last().waitFor();
  assert.deepEqual(await tv.locator('#music-grid > details > summary').allTextContents(), ['Basic decks', 'My decks']);
  await tv.locator('#backup-file').setInputFiles({
    name: 'decks.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 1, active: 'd', decks: [{ name: 'Live set', id: 'd', cards: cards.slice(0, 2) }, { name: 'Encore', id: 'e', cards: cards.slice(1) }] })),
  });
  await tv.getByLabel('Party mix', { exact: true }).uncheck();
  await tv.getByLabel('Live set', { exact: true }).check();
  await tv.getByLabel('Encore', { exact: true }).check();
  await tv.getByText('5 unique songs').waitFor();
  await tv.getByRole('button', { name: 'Create room', exact: true }).click();
  const lobbyStart = await tv.getByRole('button', { name: 'Start game' }).boundingBox();
  assert.ok(lobbyStart.y + lobbyStart.height <= 768);
  const code = await tv.locator('.code').innerText();
  await tv.addScriptTag({ url: base + 'assets/vendor/jsqr.min.js' });
  const invite = new URL(await decodeQR());
  assert.equal(invite.searchParams.get('room'), code);
  assert.match(invite.hash, /^#invite=[A-Za-z0-9_-]{32}$/);
  const phones = [];
  for (const name of ['Ada', 'Jo', 'Eli']) {
    const p = await page(360, 760);
    const link = new URL('join.html?room=' + code, base);
    if (name === 'Ada') link.hash = invite.hash;
    await p.goto(link.href);
    await p.fill('#name', name);
    await p.click('#setup button');
    if (name !== 'Ada') {
      await p.getByRole('heading', { name: 'Waiting for approval' }).waitFor();
      await p.reload();
      await p.getByRole('heading', { name: 'Waiting for approval' }).waitFor();
      await tv.getByRole('button', { name: 'Accept ' + name }).click();
    }
    await p.getByRole('heading', { name: 'You’re in, ' + name }).waitFor();
    assert.equal(new URL(p.url()).hash, '');
    phones.push(p);
  }
  await phones[0].reload();
  await phones[0].getByText('You’re in, Ada').waitFor();
  await tv.getByText('Lock lobby').click();
  await tv.getByText('Lobby locked. Only seated players can return.').waitFor();
  await tv.getByText('Start game').click();
  // Decode the actual QR pixels. All music codes must still be Spotify links.
  async function decodeQR() {
    await tv.locator('.tile svg').waitFor();
    return tv.evaluate(async () => {
      const svg = new XMLSerializer().serializeToString(document.querySelector('.tile svg'));
      const image = new Image(500, 500);
      image.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 500;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, 500, 500);
      return jsQR(ctx.getImageData(0, 0, 500, 500).data, 500, 500)?.data;
    });
  }
  async function play() {
    const url = await decodeQR();
    assert.match(url, /^https:\/\/open.spotify.com\/track\//);
    await tv.getByText('Start timer').click();
    await tv.locator('#left').waitFor();
    return cards.find(c => c.spotifyUrl === url);
  }
  const first = await play();
  const [ada, jo, eli] = phones;
  const anchor = Number(await ada.locator('#place .year b').innerText());
  const otherTimelines = tv.getByRole('button', { name: 'All timelines' });
  await otherTimelines.click();
  const starters = await tv.getByRole('dialog', { name: 'All timelines' }).locator('.year b').allTextContents();
  assert.equal(starters.length, 3);
  assert.equal(new Set(starters).size, 3);
  assert.ok(!starters.includes(String(Math.min(...cards.map(card => card.year)))));
  await tv.keyboard.press('Escape');
  await tv.getByRole('region', { name: 'Player timelines' }).locator('.tv-line').first().locator('.year span').waitFor();
  assert.equal(await ada.locator('#place .year span').count(), 0);
  await ada.fill('[name=artist]', first.artist);
  const mystery = await ada.locator('#place .mystery').boundingBox();
  const lastCard = await ada.locator('#place .year').last().boundingBox();
  const touch = await ada.context().newCDPSession(ada);
  const x = Math.round(mystery.x + mystery.width / 2);
  const y = Math.round(mystery.y + mystery.height / 2);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove', touchPoints: [{ x: Math.round(lastCard.x + lastCard.width - 3), y }],
  });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await ada.getByRole('button', { name: 'Mystery card. After ' + anchor }).waitFor();
  assert.equal(await ada.getByLabel('Move earlier').count(), 0);
  assert.equal(await ada.getByLabel('Move later').count(), 0);
  if (first.year < anchor) await ada.locator('#place .mystery').press('ArrowLeft');
  await ada.getByText('Lock in').click();
  assert.equal(await ada.locator('[name=artist]').inputValue(), first.artist);
  await ada.getByText('Submit tips').click();
  await ada.getByText('Tips saved').waitFor();
  await ada.getByRole('button', { name: 'Change placement' }).click();
  await ada.getByRole('button', { name: 'Keep saved placement' }).click();
  time += 45001;
  await tv.getByRole('button', { name: 'Continue', exact: true }).waitFor();
  assert.equal(await ada.getByLabel('Your timeline with a face-down card').locator('.mystery').count(), 1);
  await tv.getByRole('button', { name: 'Reveal', exact: true }).click();
  await tv.getByText('Ada placed it!').waitFor();
  const revealedLine = ada.getByLabel('Your revealed timeline');
  await revealedLine.locator('.year').nth(1).waitFor();
  assert.equal(await revealedLine.locator('.year').count(), 2);
  await tv.getByRole('button', { name: 'Next player', exact: true }).click();
  const second = await play();
  await jo.getByText('Your turn').waitFor();
  await eli.getByRole('button', { name: 'Tip', exact: true }).waitFor();
  const mark = Number(await jo.locator('.year b').innerText());
  if (second.year < mark) await jo.locator('#place .mystery').press('ArrowRight');
  await jo.getByText('Lock in').click();
  await jo.getByText('Submit tips').waitFor();
  await eli.getByRole('button', { name: 'Exit room' }).waitFor();
  eli.once('dialog', dialog => dialog.accept());
  await eli.getByRole('button', { name: 'Exit room' }).click();
  await eli.reload();
  await eli.getByRole('button', { name: /Rejoin room/ }).click();
  await eli.getByText(/Eli · 3 steals/).waitFor();
  time += 45001;
  await tv.getByRole('button', { name: 'Continue', exact: true }).click();
  await jo.getByRole('button', { name: 'Pass on guessing' }).click();
  const stealButton = ada.getByRole('button', { name: 'Steal', exact: true });
  await stealButton.locator('svg').waitFor();
  await stealButton.click();
  await ada.getByRole('dialog', { name: 'Steal', exact: true }).waitFor();
  await ada.fill('[name=title]', second.title + 'x');
  await ada.getByText('Scroll years').click();
  await ada.locator('.year-wheel').press('End');
  await ada.keyboard.press('Enter');
  assert.equal(await ada.locator('[name=year]').inputValue(), String(Math.max(2026, new Date().getFullYear())));
  await ada.getByText('Scroll years').click();
  await ada.locator('.year-wheel').getByRole('option', { name: String(second.year), exact: true }).click();
  assert.equal(await ada.locator('[name=year]').inputValue(), String(second.year));
  await ada.fill('[name=artist]', second.artist);
  await ada.fill('[name=year]', String(second.year + 1));
  await ada.getByText('Submit steal').click();
  await ada.getByText('Answer sent', { exact: true }).waitFor();
  await tv.getByRole('button', { name: 'Reveal', exact: true }).click();
  const review = tv.getByRole('dialog', { name: 'Review partial steal' });
  await review.getByText('Ada has the best partial match.').waitFor();
  assert.equal(await ada.getByRole('button', { name: 'Approve steal' }).count(), 0);
  const placement = review.getByLabel('Place the unclaimed card');
  await placement.selectOption({ index: 1 });
  await review.getByRole('button', { name: 'Approve steal' }).click();
  const result = tv.getByRole('dialog', { name: 'Steal result' });
  await result.getByText('Ada won the steal.', { exact: true }).waitFor();
  await result.getByRole('button', { name: 'Done' }).click();
  await tv.getByText('No pirospont this time.').waitFor();
  assert.ok((await tv.locator('#game h1').innerText()).includes('Ada'));
  assert.deepEqual(errors, []);
});

test('Wrong placement can still earn a bonus. A silent score cannot win a card', async () => {
  const { game, keys, send, view, advance } = await gameFor(['title']);
  const slot = game.songs[0].year < game.seed.year ? 1 : 0;
  if (game.songs[0].year === game.seed.year) game.songs[0].year++;
  const answers = { title: game.songs[0].title };
  game.players[3].credits = 1;
  send('place', keys[0], { slot });
  const before = JSON.stringify(view(2));
  send('quiet', keys[1], { answers });
  assert.equal(JSON.stringify(view(2)), before);
  send('tip', keys[0], { answers });
  assert.equal(view(0).phase, 'turn');
  advance(30100);
  assert.equal(view(0).phase, 'reveal');
  assert.throws(() => send('steal', keys[3], { answers }), /steal/);
  assert.equal(view(3).players[3].credits, 1);
  advance(50100);
  assert.equal(view(0).players[0].credits, 1);
  assert.equal(view(0).winner, null);
  assert.equal(game.players[1].dots, 1);
  assert.equal(view(1).players[1].timeline.length, 1);
  assert.equal(view(1).dots, undefined);
});

test('Room codes and host privileges stay separate, and lobby seats can be released', async t => {
  const { rooms } = await import('../server/api.mjs');
  const { starterSongs: cards } = await import('../assets/starter.mjs');
  const { request, stop } = rooms();
  t.after(stop);
  const options = { action: 'create', privacy: 'friends', cards, seconds: 50, target: 5, required: ['title'] };
  const first = request(options), second = request(options);
  const guest = request({ action: 'join', name: 'Ada', code: first.code });
  assert.throws(() => request({ action: 'state', code: second.code, key: guest.key }), /session/);
  request({ action: 'leave', code: first.code, key: guest.key });
  assert.deepEqual(request({ action: 'state', code: first.code, key: first.key }).players, []);
  assert.throws(() => request({ action: 'state', code: first.code, key: guest.key }), /session/);
  request({ action: 'close', code: first.code, key: first.key });
  assert.throws(() => request({ action: 'state', code: first.code, key: first.key }), /expired/);
});

test('Steals cost exactly one on submission, on winning, or never according to room settings', async () => {
  for (const spending of ['submit', 'win', 'keep']) {
    const { game, keys, send, view, advance } = await gameFor(['year']);
    game.spending = spending;
    for (const p of game.players.slice(1)) p.credits = 2;
    game.songs[0].year = 1900;
    game.seed.year = 1901;
    send('place', keys[0], { slot: 1 });
    advance(30100);
    assert.throws(() => send('steal', keys[1], { answers: {} }), /answer/);
    assert.equal(view(1).players[1].credits, 2);
    send('steal', keys[1], { answers: { year: '1999' } });
    assert.equal(view(1).players[1].credits, spending === 'submit' ? 1 : 2);
    send('steal', keys[2], { answers: { year: '1900' } });
    assert.equal(view(1).winner, 2);
    assert.equal(view(1).players[2].credits, spending === 'keep' ? 3 : 2);
    assert.equal(view(1).players[3].credits, 2);
  }
});

test('Placement stays locked, while a tip in flight at zero can still beat a challenger', async () => {
  const { game, keys, send, view, advance } = await gameFor(['title']);
  game.players[1].credits = 2;
  const song = game.songs[0];
  const answers = { title: song.title };
  send('place', keys[0], { slot: song.year <= game.seed.year ? 0 : 1 });
  advance(30100);
  assert.equal(view(0).phase, 'steal');
  assert.equal(view(1).song, undefined);
  send('tip', keys[0], { phase: 'turn', answers });
  assert.equal(view(0).phase, 'reveal');
  assert.equal(view(0).players[0].timeline.length, 2);
  assert.equal(view(0).players[0].credits, 1);
  assert.throws(() => send('steal', keys[1], { answers }), /steal/);
  assert.equal(view(0).players[1].credits, 2);
});

test('When the challenger wins the overtime race, later tips are closed', async () => {
  const { game, keys, send, view, advance } = await gameFor(['artist']);
  const song = game.songs[0];
  game.players[1].credits = 1;
  send('place', keys[0], { slot: song.year <= game.seed.year ? 0 : 1 });
  advance(30100);
  send('steal', keys[1], { answers: { artist: song.artist } });
  assert.throws(() => send('tip', keys[0], { answers: { artist: song.artist } }), /ended/);
  assert.equal(view(0).players[0].credits, 0);
  assert.equal(view(0).players[0].timeline.length, 2);
  assert.equal(view(0).challenger, 1);
});

test('A missed deadline never removes a previous card or ends a continuing game', async () => {
  const { game, keys, send, view, advance } = await gameFor(['title']);
  game.players[0].credits = 2;
  game.players[1].credits = 1;
  const before = structuredClone(game.players[0]);
  send('preview', keys[0], { slot: 1 });
  advance(30100);
  assert.equal(view(0).missed, true);
  assert.throws(() => send('tip', keys[0]), /first/);
  send('steal', keys[1], { answers: { title: game.songs[0].title } });
  assert.deepEqual(game.players[0], before);
  assert.equal(view(0).phase, 'reveal');
});

test('Card transfer requires the configured placement and year criteria, even for successful steals', async () => {
  for (const [rule, placed, exact, winner] of [
    ['miss-year', true, true, 0], ['miss-year', false, true, 1], ['miss-year', false, false, null],
    ['none', false, true, null], ['any-year', true, true, 1], ['any-year', true, false, 0],
    ['miss', false, false, 1], ['miss', true, true, 0],
  ]) {
    const { game, keys, send, view, advance } = await gameFor(['artist']);
    game.cardRule = rule;
    game.players[1].credits = 1;
    game.seed.year = 1999;
    const song = game.songs[0];
    song.year = 2000;
    send('place', keys[0], { slot: placed ? 1 : 0 });
    send('tip', keys[0], { answers: {} });
    advance(30100);
    send('steal', keys[1], { answers: { artist: song.artist, year: exact ? '2000' : '2001' } });
    const result = view(0);
    assert.equal(result.winner, winner);
    assert.equal(result.challenger, 1);
    assert.equal(result.players[1].credits, 1);
    assert.equal(result.players[0].timeline[0].year, 1999);
  }
});

test('An exact year alone cannot beat an identity question or steal a card', async () => {
  const { game, keys, send, view, advance } = await gameFor(['title', 'year']);
  game.players[1].credits = 1;
  advance(30100);
  send('steal', keys[1], { answers: { year: String(game.songs[0].year) } });
  assert.equal(view(1).winner, null);
  assert.equal(view(1).challenger, null);
  assert.equal(view(1).players[1].credits, 0);
});

test('Configured tip requirements are independent of placement and the quiet game', async () => {
  for (const tipRule of ['title', 'artist', 'either', 'both']) {
    const { game, keys, send, view, advance } = await gameFor();
    game.tipRule = tipRule;
    const song = game.songs[0];
    send('place', keys[0], { slot: song.year <= game.seed.year ? 0 : 1 });
    send('tip', keys[0], { answers: { artist: song.artist } });
    advance(30100);
    assert.equal(view(1).winner, 0);
    assert.equal(view(0).players[0].credits, ['artist', 'either'].includes(tipRule) ? 1 : 0);
  }
});

test('Typo rules count swaps, missing, extra and replaced letters, preserving numbers and short names', async () => {
  const { matches } = await import('../server/matching.mjs');
  const song = { title: 'September', artist: 'Beyoncé feat. Jay-Z', year: 1978 };
  for (const text of ['Septmeber', 'Septmber', 'Septembber', 'Septembar']) {
    assert.ok(matches('title', text, song, 'standard'));
    assert.ok(!matches('title', text, song, 'strict'));
  }
  assert.ok(matches('artist', 'BEYONCE', song, 'strict'));
  assert.ok(matches('artist', 'Beyonxe', song, 'standard'));
  assert.ok(!matches('title', 'Septambor', song, 'standard'));
  assert.ok(matches('title', 'Septambor', song, 'relaxed'));
  assert.ok(!matches('title', 'Septamborx', song, 'relaxed'));
  assert.ok(!matches('artist', 'ABBC', { artist: 'ABBA' }, 'relaxed'));
  assert.ok(!matches('title', 'Summer of 68', { title: 'Summer of 69' }, 'relaxed'));
  assert.ok(!matches('year', '1987', song, 'relaxed'));
  assert.ok(!matches('year', '1979', song, 'relaxed'));
});

test('Room spelling applies to quiet guesses, on-turn tips and steals', async () => {
  for (const rule of ['strict', 'standard', 'relaxed']) {
    const { game, keys, send, view, advance } = await gameFor(['title']);
    game.spelling = rule;
    game.songs[0].title = 'September';
    game.players[1].credits = 1;
    send('quiet', keys[3], { answers: { title: 'Septmeber' } });
    assert.equal(game.players[3].dots, Number(rule !== 'strict'));
    send('place', keys[0], { slot: 1 });
    send('tip', keys[0], { answers: { title: 'Septambor' } });
    advance(30100);
    if (rule === 'relaxed') assert.equal(view(0).bonus, true);
    else {
      send('steal', keys[1], { answers: { title: 'Septmber' } });
      assert.equal(view(0).challenger, rule === 'strict' ? null : 1);
    }
  }
});

test('Host can reassign and undo a disputed steal without duplicating costs, cards or publishing guesses', async () => {
  const { view: snapshot } = await import('../server/game.mjs');
  for (const spending of ['submit', 'win', 'keep']) {
    const { game, keys, send, view, advance } = await gameFor(['title']);
    const host = () => snapshot(game, game.host);
    game.spending = spending;
    game.players[1].credits = game.players[2].credits = 1;
    const song = game.songs[0];
    const year = String(song.year);
    send('quiet', keys[3], { answers: { title: song.title } });
    advance(30100);
    send('steal', keys[1], { answers: { title: 'Alternate spelling', year } });
    assert.equal(host().attempts, undefined);
    send('steal', keys[2], { answers: { title: song.title, year } });
    const original = structuredClone(view(1));
    const id = host().reviewId;
    assert.ok(!JSON.stringify(original).includes('Alternate spelling'));
    assert.equal(host().attempts[0].answers.title, 'Alternate spelling');
    assert.equal(host().attempts.length, 2);
    assert.throws(() => send('award', keys[2], { index: 1 }), /host/);
    assert.throws(() => send('award', game.host, { index: 3 }), /submitted/);
    assert.throws(() => send('award', game.host, { index: 0 }), /submitted/);
    send('award', game.host, { index: 1 });
    assert.equal(view(1).challenger, 1);
    assert.equal(view(1).winner, 1);
    assert.deepEqual(view(1).players.map(p => p.timeline.length), [1, 2, 1, 1]);
    assert.equal(view(1).players[1].credits, spending === 'keep' ? 2 : 1);
    assert.equal(view(1).players[2].credits, spending === 'submit' ? 0 : 1);
    assert.throws(() => send('award', game.host, { index: 1, reviewId: id }), /changed/);
    assert.throws(() => send('award', game.host, { index: 1 }), /submitted/);
    send('undo', game.host);
    assert.deepEqual(view(1), original);
    send('next', game.host);
    assert.equal(host().attempts, undefined);
    assert.throws(() => send('award', game.host, { index: 1 }), /no longer/);
  }
});

test('Party decisions leave exact-year and protected placement rules intact', async () => {
  for (const placed of [true, false]) {
    const { game, keys, send, view, advance } = await gameFor(['artist']);
    game.songs[0].year = 2000;
    game.seed.year = 1990;
    game.players[1].credits = 1;
    send('place', keys[0], { slot: placed ? 1 : 0 });
    send('tip', keys[0], { answers: {} });
    advance(30100);
    send('steal', keys[1], { answers: { artist: 'Alias', year: placed ? '2000' : '2001' } });
    send('award', game.host, { index: 1 });
    assert.equal(view(1).challenger, 1);
    assert.equal(view(1).winner, placed ? 0 : null);
    assert.equal(view(1).players[1].timeline.length, 1);
    assert.equal(view(0).players[0].timeline.length, placed ? 2 : 1);
  }
});

test('Private invitations, host approval, rotation, expiry and room isolation', async t => {
  const { rooms } = await import('../server/api.mjs');
  const { starterSongs: cards } = await import('../assets/starter.mjs');
  let now = 0;
  const { request, stop } = rooms(() => now);
  t.after(stop);
  const options = { action: 'create', cards, seconds: 50, target: 5, required: ['title'] };
  const a = request(options);
  const b = request({ ...options, privacy: 'strict' });
  const join = (room, name, invite) => request({ action: 'join', code: room.code, name, invite });
  const act = (room, action, extra = {}) => request({ code: room.code, key: room.key, action, ...extra });
  const ada = join(a, 'Ada', a.lobby.invite);
  assert.equal(ada.players.length, 1);
  assert.equal(ada.lobby, undefined);
  assert.throws(() => act({ ...b, key: ada.key }, 'state'), /session/);
  const assignedToHost = join(a, 'Jo', b.lobby.invite);
  assert.equal(assignedToHost.waiting, true);
  assert.equal(assignedToHost.players, undefined);
  assert.equal(act(b, 'state').lobby.requests.length, 0);
  const id = act(a, 'state').lobby.requests[0].id;
  assert.notEqual(id, assignedToHost.key);
  assert.throws(() => act(ada, 'approve', { id }), /host/);
  assert.throws(() => act(b, 'approve', { id }), /ended/);
  act(a, 'approve', { id });
  assert.equal(act(assignedToHost, 'state').players.length, 2);

  const rotated = act(a, 'rotate');
  assert.notEqual(rotated.lobby.invite, a.lobby.invite);
  const oldInvite = join(a, 'Eli', a.lobby.invite);
  assert.equal(oldInvite.waiting, true);
  act(a, 'decline', { id: act(a, 'state').lobby.requests[0].id });
  assert.throws(() => act(oldInvite, 'state'), /session/);
  act(a, 'lock', { locked: true });
  assert.throws(() => join(a, 'Eli', rotated.lobby.invite), /locked/);
  assert.equal(act(ada, 'state').phase, 'lobby');
  act(a, 'lock', { locked: false });
  const prompt = join(a, 'Eli');
  act(a, 'start', { round: 0, phase: 'lobby' });
  assert.equal(act(prompt, 'state').waiting, true);
  act(a, 'approve', { id: act(a, 'state').lobby.requests[0].id });
  assert.equal(act(prompt, 'state').waitingForTurn, true);
  assert.equal(join(a, 'Late', rotated.lobby.invite).waitingForTurn, true);
  assert.equal(act(ada, 'state').phase, 'cue');

  const strict = join(b, 'Jo', b.lobby.invite);
  assert.equal(strict.waiting, true);
  now += 120_000;
  assert.throws(() => act(strict, 'state'), /session/);
});

test('HTTP admission rate limits include unknown codes and ignore forwarding headers on LAN', async t => {
  const { startServer } = await import('../server/local.mjs');
  let now = 1;
  const server = startServer(() => now);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/room';
  const attempt = n => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Real-IP': '192.0.2.' + n },
    body: JSON.stringify({ action: 'join', name: 'Ada', code: 'ABC234' }),
  });
  for (let n = 1; n <= 40; n++) {
    const response = await attempt(n);
    assert.equal(response.status, 400);
    await response.text();
  }
  const limited = await attempt(41);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '60');
  await limited.text();
  now += 60_000;
  const recovered = await attempt(42);
  assert.equal(recovered.status, 400);
  await recovered.text();
});

test('HTTPS proxy mode expects the configured Host and Origin', async t => {
  const http = require('node:http');
  const { startServer } = await import('../server/local.mjs');
  const { starterSongs: cards } = await import('../assets/starter.mjs');
  const publicOrigin = 'https://room.example.test';
  const server = startServer(Date.now, { publicOrigin });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  function create(host, origin) {
    return new Promise((resolve, reject) => {
      const body = JSON.stringify({ action: 'create', cards, seconds: 30, target: 10, required: ['title'] });
      const req = http.request({ host: '127.0.0.1', port: server.address().port, path: '/api/room', method: 'POST',
        headers: { Host: host, Origin: origin, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      }, res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => resolve({ status: res.statusCode, data: chunks.length && JSON.parse(Buffer.concat(chunks)) }));
        res.on('error', reject);
      });
      req.on('error', reject);
      req.end(body);
    });
  }
  assert.equal((await create('other.example.test', publicOrigin)).status, 403);
  assert.equal((await create('room.example.test', 'https://other.example.test')).status, 400);
  const { status, data } = await create('room.example.test', publicOrigin);
  assert.equal(status, 200);
  assert.equal(data.joinOrigin, undefined);
  assert.equal(data.lobby.privacy, 'private');
});

test('Cloud preview serves the app and keeps invitations and room requests on its HTTPS origin', async t => {
  const http = require('node:http');
  const { startServer } = await import('../server/local.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  const previewHost = 'abc123--3000--preview.chatgpt.site';
  const origin = 'https://' + previewHost;
  const server = startServer(Date.now, { previewHost });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  function send(path, { host = previewHost, from = origin, body } = {}) {
    return new Promise((resolve, reject) => {
      const headers = { Host: host };
      if (body) Object.assign(headers, { Origin: from, 'Content-Type': 'application/json' });
      const req = http.request({
        hostname: '127.0.0.1', port: server.address().port, path, headers, method: body ? 'POST' : 'GET',
      }, res => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, data }));
      });
      req.on('error', reject);
      if (body) req.write(JSON.stringify(body)); // Exercise a proxy that forwards a streamed body.
      req.end();
    });
  }
  assert.equal((await send('/room.html')).status, 200);
  assert.equal((await send('/join.html')).status, 200);
  assert.equal((await send('/decks/myster-base-decks.json')).headers['content-type'], 'application/json');
  assert.equal((await send('/library/manage.html?base=1')).headers.location, '/manage.html?base=1');
  assert.equal((await send('/room.html', { host: 'different.example' })).status, 403);
  const create = { action: 'create', cards: starterSongs.slice(0, 4), seconds: 30,
    target: 5, required: ['title'], privacy: 'strict' };
  const path = '/api/room';
  assert.equal((await send(path, { body: create, from: 'https://different.example' })).status, 400);
  const created = await send(path, { body: create });
  assert.equal(created.status, 200);
  const tv = JSON.parse(created.data);
  assert.equal(tv.joinOrigin, origin);
  const join = await send(path, { host: '127.0.0.1:' + server.address().port,
    body: { action: 'join', name: 'Guest', code: tv.code, invite: tv.lobby.invite } });
  assert.equal(join.status, 200);
  assert.equal(JSON.parse(join.data).waiting, true);
  const state = JSON.parse((await send(path, { body: { action: 'state', code: tv.code, key: tv.key } })).data);
  const id = state.lobby.requests[0].id;
  assert.equal(JSON.parse((await send(path, { body: { action: 'approve', code: tv.code, key: tv.key, id } })).data).players.length, 1);
});
