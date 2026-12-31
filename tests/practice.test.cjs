const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

test('turn length and winning target share the same row at phone, tablet and TV widths', async t => {
  const { startServer } = await import('../server/local.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/room.html`);
  for (const width of [320, 393, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const duration = await page.locator('#duration').boundingBox();
    const target = await page.locator('.goal-stepper').boundingBox();
    assert.ok(Math.abs(duration.y - target.y) < .5, `top alignment at ${width}px`);
    assert.ok(Math.abs(duration.height - target.height) < .5, `height alignment at ${width}px`);
  }
  await page.getByRole('button', { name: 'Increase target' }).click();
  assert.equal(await page.locator('#goal').inputValue(), '9');
  await page.getByRole('button', { name: 'Decrease target' }).click();
  assert.equal(await page.locator('#goal').inputValue(), '8');
});

async function setup(t, config) {
  const { rooms } = await import('../server/api.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  let now = 100;
  const { request, stop } = rooms(() => now, { testing: true });
  t.after(stop);
  const options = { cards: starterSongs.slice(0, 6), required: ['title', 'artist'], seconds: 30, target: 5 };
  const initial = request({ action: 'create', ...options, ...config });
  const send = (s, action, extra) => ({ key: s.key, ...request({ code: s.code, key: s.key, phase: s.phase, round: s.round,
    reviewId: s.reviewId, action, ...extra }) });
  return { initial, send, advance: n => { now += n; } };
}

test('same-screen practice runs through sleep, scoring, computer turns and replay', async t => {
  const { initial, send, advance } = await setup(t, { practice: true, computers: 3 });
  assert.equal(initial.phase, 'cue');
  assert.equal(initial.players.length, 4);
  assert.throws(() => send(initial, 'join', { name: 'Eli' }), /started/);
  let s = send(initial, 'play');
  assert.equal(s.me, 0);
  s = send(s, 'place', { slot: 0 });
  s = send(s, 'tip', { answers: {} });
  for (let i = 0; i < 5; i++) {
    assert.equal(s.song, undefined);
    assert.equal(s.dots, undefined);
    assert.equal(s.payload, undefined);
    advance(65000);
    s = send(s, 'state');
    if (s.phase === 'steal') s = send(s, 'end-steals');
    assert.ok(s.song);
    if (s.confirmFinal) s = send(s, 'confirm');
    if (s.phase === 'finished') break;
    s = send(s, 'next');
    assert.equal(s.turn, (i + 1) % 4);
    s = send(s, 'play');
  }
  assert.equal(s.phase, 'finished');
  assert.equal(s.dots.length, 4);
  const replay = send(s, 'again');
  assert.equal(replay.phase, 'cue');
  assert.ok(replay.players.every(p => !p.credits && p.timeline.length === 1));
});

test('only the designated phone gets the cue and timer controls, with host fallback', async t => {
  const { initial: host, send } = await setup(t, { computers: 1, privacy: 'friends' });
  const guest = send(host, 'join', { name: 'Eli' });
  const other = send(host, 'join', { name: 'Sam' });
  send(host, 'music', { index: 0, name: 'Eli' });
  const cue = send(host, 'start');
  const music = send(guest, 'state');
  const player = send(other, 'state');
  assert.equal(cue.players.length, 3);
  assert.equal(music.payload, cue.payload);
  assert.equal(player.payload, undefined);
  assert.throws(() => send(player, 'play'), /host/);
  assert.throws(() => send(music, 'skip'), /host/);
  assert.equal(send(music, 'play').phase, 'turn');
  assert.throws(() => send(cue, 'play'), /changed/);
  assert.equal(send(music, 'state').payload, undefined);
});

test('Android test targets QRSong only and preserves the scanned track, with no invite in fallback', async () => {
  const { musicLink } = await import('../assets/music-link.mjs');
  const page = 'https://example.org/join.html?room=ABCDEF#invite=private';
  const track = 'https://open.spotify.com/track/4PTG3Z6ehGkBFwjybzWkR8';
  const provider = 'https://api.qrsong.io/qr2/19005/1771';
  assert.equal(musicLink(provider, false, page).href, provider);
  assert.equal(musicLink(track, false, page), null);
  assert.equal(musicLink(track + ';end', true, page), null);
  assert.equal(musicLink('https://youtu.be/dQw4w9WgXcQ', true, page), null);
  const { href } = musicLink(track, true, page);
  assert.ok(href.startsWith(track.replace('https:', 'intent:') + '#Intent;scheme=https;package=nl.rickgroenewegen.qrsong;'));
  assert.ok(href.includes(encodeURIComponent('https://example.org/join.html?room=ABCDEF#scan-song')));
  assert.ok(!href.includes('private'));
});

test('phone shows all base decks on entry, runs solo practice and restores a live turn', async t => {
  const { startServer } = await import('../server/local.mjs');
  const server = startServer(Date.now, { testing: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, userAgent: 'Android Chrome' });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/soundcheck.html');
  await page.locator('.tile svg').waitFor();
  assert.match(await page.locator('#direct a').getAttribute('href'), /^intent:/);
  await page.goto(base + '/deck.html');
  await page.getByRole('button', { name: 'Choose decks' }).click();
  const chooser = page.getByRole('dialog', { name: 'Choose decks' });
  await chooser.getByRole('button', { name: 'My deck', exact: true }).click();
  await chooser.getByRole('button', { name: /Hungarian classics/ }).click();
  await chooser.getByRole('button', { name: 'Use selected decks' }).click();
  await page.getByText('Card 1 of 98', { exact: true }).waitFor();
  await page.selectOption('#deck-mode', 'qrsong');
  await page.getByText('Card 1 of 112').waitFor();
  await page.reload();
  await page.getByText('Card 1 of 112').waitFor();
  assert.equal(await page.locator('#deck-mode').inputValue(), 'qrsong');
  await page.goto(base + '/room.html?practice=1');
  assert.deepEqual(await page.locator('#duration option').allTextContents(),
    ['30 seconds', '40 seconds', '45 seconds', '50 seconds', '60 seconds', '75 seconds', '90 seconds']);
  await page.locator('#duration').selectOption('90');
  await page.getByRole('button', { name: 'Choose decks' }).click();
  await page.getByText('21 base decks available').waitFor();
  await page.getByLabel('Classical Top 150', { exact: true }).check();
  assert.match(await page.locator('#mix-count').textContent(), /171 unique songs/);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Choose decks' }).click();
  assert.ok(await page.getByLabel('Classical Top 150', { exact: true }).isChecked());
  await page.getByText('Start practice').click();
  await page.locator('.tile svg').waitFor();
  await page.getByText('Try QRSong on Android').waitFor();
  await page.getByText('Start timer').click();
  await page.locator('#place').waitFor();
  await page.reload();
  await page.locator('#place').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByText('Lock in').click();
  await page.locator('#guess').waitFor();
  await page.getByText('Submit tips').click();
  await page.getByText('Tips saved').waitFor();
  assert.deepEqual(errors, []);
});

test('GitHub Pages routes rooms to the hosted API origin and forwards validated invitation fields', async t => {
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const site = 'https://myster-phone-beta.balynth.chatgpt.site/';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(site).origin) return route.fulfill({ body: 'hosted' });
    if (url.pathname.endsWith('.html')) return route.fulfill({ path: require('node:path').basename(url.pathname) });
    return route.abort();
  });
  for (const path of ['room.html', 'room.html?practice=1', 'join.html']) {
    await page.goto('https://balinttel.github.io/music-card-game/' + path + '#invite=private', { waitUntil: 'commit' });
    await page.waitForURL(site + path, { timeout: 5000 });
    assert.equal(page.url(), site + path);
  }
  const token = 'A'.repeat(32);
  await page.goto('https://balinttel.github.io/music-card-game/join.html?room=abc234&ignore=yes#invite=' + token, { waitUntil: 'commit' });
  await page.waitForURL(site + 'join.html?room=ABC234#invite=' + token);
});

test('the music phone scan starts the room clock after the configured delay', async t => {
  const { initial: host, send, advance } = await setup(t, { computers: 1, privacy: 'friends', scanDelay: 3 });
  const guest = send(host, 'join', { name: 'Eli' });
  const other = send(host, 'join', { name: 'Sam' });
  send(host, 'music', { index: 0, name: 'Eli' });
  const cue = send(host, 'start');
  const music = send(guest, 'state');
  const player = send(other, 'state');
  assert.throws(() => send(player, 'scan-play', { payload: cue.payload }), /host/);
  assert.throws(() => send(music, 'scan-play', { payload: 'different song' }), /current song/);
  let scanned = send(music, 'scan-play', { payload: cue.payload });
  assert.equal(scanned.phase, 'lead-in');
  assert.equal(scanned.until - scanned.now, 3000);
  assert.throws(() => send(music, 'scan-play', { payload: cue.payload }), /changed/);
  assert.throws(() => send(scanned, 'place', { slot: 0 }), /turn/);
  advance(2999);
  assert.equal(send(host, 'state').phase, 'lead-in');
  advance(1);
  scanned = send(host, 'state');
  assert.equal(scanned.phase, 'turn');
  assert.equal(scanned.until - scanned.now, 30000);
  assert.equal(scanned.canRestartTimer, true);
  assert.throws(() => send(send(guest, 'state'), 'restart-timer'), /host/);
  advance(1500);
  scanned = send(scanned, 'restart-timer', { phase: 'lead-in' });
  assert.equal(scanned.until - scanned.now, 30000);
  assert.equal(scanned.canRestartTimer, undefined);
});

test('the room camera ignores a different QR and arms the timer on the current code', async t => {
  const { startServer } = await import('../server/local.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  const server = startServer(() => 1000, { testing: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  async function request(action, details) {
    const response = await fetch(origin + '/api/room', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...details }),
    });
    assert.ok(response.ok, await response.clone().text());
    return response.json();
  }
  const created = await request('create', {
    cards: starterSongs.slice(0, 5), required: ['title'], privacy: 'friends',
    seconds: 30, target: 5, computers: 1, scanDelay: 3,
  });
  const session = { code: created.code, key: created.key };
  const hostLobby = { ...session, phase: 'lobby', round: 0 };
  const guest = await request('join', { code: session.code, name: 'Eli' });
  const cue = await request('start', hostLobby);
  assert.equal(cue.music, -1);

  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ userAgent: 'Mozilla/5.0 (Android 13) Chrome/133.0', serviceWorkers: 'block' });
  page.setDefaultTimeout(8000);
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  await page.addInitScript(({ code, key }) => {
    sessionStorage.setItem('myster.party.phone', JSON.stringify({ code, key }));
    window.testCode = 'different song';
    window.jsQR = () => ({ data: window.testCode });
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      context.fillRect(0, 0, canvas.width, canvas.height);
      const stream = canvas.captureStream(10);
      let color = 0;
      const frame = setInterval(() => {
        if (stream.getVideoTracks()[0].readyState === 'ended') return clearInterval(frame);
        context.fillStyle = (++color % 2) ? 'black' : 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
      }, 100);
      window.testCamera = stream.getVideoTracks()[0];
      return stream;
    };
  }, { code: guest.code, key: guest.key });
  await page.goto(origin + '/join.html');
  await page.getByText('To use Scan & play on this phone', { exact: false }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Scan & play' }).count(), 0);
  await request('music', { ...session, phase: 'cue', round: cue.round, name: 'Eli', index: 0 });
  await page.getByRole('button', { name: 'Scan & play' }).click();
  await page.getByText('That QR is for a different song.', { exact: false }).waitFor();
  assert.equal((await request('state', session)).phase, 'cue');
  await page.evaluate(payload => { window.testCode = payload; }, cue.payload);
  const handoff = page.getByRole('link', { name: 'Open QRSong' });
  await handoff.waitFor();
  assert.equal(await handoff.getAttribute('target'), null);
  assert.equal(page.context().pages().length, 1);
  const intent = await handoff.getAttribute('href');
  const fallback = decodeURIComponent(/S\.browser_fallback_url=([^;]+);/.exec(intent)[1]);
  assert.equal(fallback, origin + '/join.html#scan-song');
  const joinedSession = await page.evaluate(() => sessionStorage.getItem('myster.party.phone'));
  // Simulate Android's rejected app link without opening a provider.
  await page.evaluate(url => { location.href = url; }, fallback);
  await page.getByText('QRSong did not open from this link.', { exact: false }).waitFor();
  assert.equal(page.url(), origin + '/join.html');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('myster.party.phone')), joinedSession);
  assert.equal(await page.evaluate(() => window.testCamera.readyState), 'ended');
  assert.equal((await request('state', session)).phase, 'lead-in');
});
