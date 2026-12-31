const { test } = require('node:test');
const assert = require('node:assert/strict');

test('invitation validation keeps the private fragment on allowed join pages', async () => {
  const { parseInvitation } = await import('../assets/room-invitation.mjs');
  const app = new URL('http://127.0.0.1:3000/join.html');
  const token = 's'.repeat(32);
  const fields = '?room=abc234#invite=' + token;
  for (const root of [app.origin, 'https://myster-playtest.balynth.chatgpt.site', 'https://balinttel.github.io/music-card-game']) {
    assert.deepEqual(parseInvitation(root + '/join.html' + fields, app), { code: 'ABC234', token });
  }
  for (const url of ['https://unrelated.example/join.html', app.origin + '/wrong.html', 'https://balinttel.github.io/join.html']) {
    assert.equal(parseInvitation(url + fields, app), null);
  }
  assert.deepEqual(parseInvitation(app.href + '?room=ABC234#invite=invalid', app), { code: 'ABC234', token: null });
});

test('only the music phone can start, pause, resume and advance the current YouTube song', async t => {
  const { rooms } = await import('../server/api.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  let now = 100;
  const { request, stop } = rooms(() => now);
  t.after(stop);
  const create = { action: 'create', cards: starterSongs.slice(0, 5), provider: 'youtube', required: ['title'], seconds: 30, privacy: 'strict' };
  assert.throws(() => request({ ...create, target: 4 }), /5 to 17/);
  assert.throws(() => request({ ...create, target: 18 }), /5 to 17/);
  assert.throws(() => request({ ...create, target: 5, computers: 1 }), /playtest/);
  assert.equal(request({ ...create, target: 17 }).target, 17);
  let host = request({ ...create, target: 5 });
  const hostKey = host.key;
  const code = host.code;
  const send = (acting, action, details) => request({ code, key: acting.key ?? hostKey, phase: acting.phase, round: acting.round, action, ...details });
  function join(name, music = false) {
    const guest = send(host, 'join', { name, music, invite: host.lobby.invite });
    assert.equal(guest.waiting, true);
    host = send(host, 'state');
    host = send(host, 'approve', { id: host.lobby.requests.find(request => request.name === name).id });
    return { ...send(guest, 'state'), key: guest.key };
  }
  const guest = join('Ada');
  join('Jo');
  let music = join('Radio', true);
  assert.equal(music.dedicatedMusic, true);
  assert.equal(music.players.length, 2);
  assert.equal(music.controller, true);
  assert.ok(music.lobby);
  host = send(host, 'start');
  music = { ...send(music, 'state'), key: music.key };
  const player = { ...send(guest, 'state'), key: guest.key };
  assert.equal(player.payload, undefined);
  assert.equal(player.scanCode, undefined);
  assert.match(music.payload, /^https:\/\/www\.youtube\.com\/watch\?v=/);
  assert.equal(host.payload, undefined);
  assert.throws(() => send(player, 'music-playing', { payload: host.scanCode }), /assigned/);
  assert.throws(() => send(music, 'music-playing', { payload: 'different song' }), /changed/);
  assert.throws(() => send(music, 'music-next', { payload: music.scanCode }), /finish this round/);
  now += 45000;
  assert.equal(send(host, 'state').phase, 'cue');
  const result = send(music, 'music-playing', { payload: music.scanCode });
  assert.equal(result.phase, 'lead-in');
  assert.equal(result.until, now + 3000);
  now += 1000;
  assert.equal(send(music, 'music-playing', { payload: music.scanCode }).until, result.until);
  now += 2001;
  const turn = send(host, 'state');
  assert.equal(turn.phase, 'turn');
  assert.equal(turn.until, result.until + 30_000);
  assert.equal(send(music, 'music-playing', { payload: music.scanCode }).until, turn.until);
  now += 5000;
  const paused = send(music, 'music-paused', { payload: music.scanCode });
  assert.equal(paused.pausedMs, turn.until - now);
  now += 40000;
  assert.equal(send(host, 'state').pausedMs, paused.pausedMs);
  assert.throws(() => send({ ...player, phase: 'turn' }, 'place', { slot: 0 }), /paused the clock/);
  const resumed = send(music, 'music-playing', { payload: music.scanCode });
  assert.equal(resumed.until, now + paused.pausedMs);
  now = resumed.until + 1;
  let reveal = send(host, 'state');
  if (reveal.phase === 'steal') reveal = send(reveal, 'end-steals');
  assert.equal(reveal.phase, 'reveal');
  const next = send(music, 'music-next', { payload: music.scanCode });
  assert.equal(next.round, 2);
  assert.equal(next.phase, 'cue');
  assert.notEqual(next.scanCode, music.scanCode);
  assert.throws(() => send(music, 'music-next', { payload: music.scanCode }), /changed/);

});

test('the TV player loads each song directly after admission and keeps the playback gate', async t => {
  const { chromium } = require('playwright');
  const { startServer } = await import('../server/local.mjs');
  const { starterSongs } = await import('../assets/starter.mjs');
  let advanceTime = 0;
  const server = startServer(() => Date.now() + advanceTime, { testing: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const api = async body => (await fetch(base + 'api/room', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })).json();
  const host = await api({ action: 'create', provider: 'youtube', cards: starterSongs.slice(0, 5),
    target: 5, seconds: 30, scanDelay: 3, computers: 1 });
  assert.ok(host.key, host.error);
  const input = { code: host.code, key: host.key, round: 0, phase: 'lobby' };
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(async () => {
    try { await browser.close(); }
    finally { server.close(); }
  });
  const tv = await browser.newPage();
  await tv.route('**/api/room', async route => {
    const response = await route.fetch();
    const data = await response.json();
    // In production the TV and music phone use the same public origin.
    if (data.joinOrigin) data.joinOrigin = new URL(base).origin;
    return route.fulfill({ response, json: data });
  });
  const phone = await browser.newPage({ viewport: { width: 393, height: 851 }, reducedMotion: 'reduce' });
  phone.setDefaultTimeout(12000);
  await phone.route('https://www.youtube.com/**', route => {
    if (!route.request().url().endsWith('/iframe_api')) return route.fulfill({ body: '' });
    return route.fulfill({ contentType: 'text/javascript', body:
      'window.YT = { PlayerState: { PLAYING: 1 }, Player: class {' +
      'constructor(frame, { events }) { this.events = events; this.frame = frame; window.simulatedPlayer = this; setTimeout(() => events.onReady({ target: this }), 10); }' +
      'loadVideoById(id, position) { window.requestedVideo = id; window.position = position; } getCurrentTime() { return 17; } playVideo() { window.requestedVideo = "fallback"; window.position = Number(new URL(this.frame.src).searchParams.get("start")); } destroy() {} } }; window.onYouTubeIframeAPIReady();' });
  });
  await tv.addInitScript(({ code, key }) => sessionStorage.setItem('myster.party.tv', JSON.stringify({ code, key })), input);
  await tv.goto(base + 'room.html');
  await phone.goto(base + 'join.html');
  async function scan(button) {
    await phone.getByRole('button', { name: button, exact: true }).click();
    const tile = tv.locator('.tile svg').first();
    await tile.waitFor();
    await phone.locator('.room-scanner input').setInputFiles({
      name: 'qr.png', mimeType: 'image/png', buffer: await tile.screenshot(),
    });
  }
  await scan('Scan invitation');
  try {
    await phone.waitForFunction(code => document.querySelector('#code').value === code, host.code, { timeout: 3500 });
  } catch {
    assert.fail(await phone.locator('main, .room-scanner').allTextContents());
  }
  await phone.locator('#name').fill('Spare');
  await phone.locator('#join-music').check();
  await phone.getByRole('button', { name: 'Join room', exact: true }).click();
  await tv.getByRole('button', { name: 'Accept Spare' }).click();
  await phone.getByRole('heading', { name: 'Music phone · Spare' }).waitFor();
  await phone.getByRole('button', { name: 'Open menu' }).click();
  await phone.getByRole('navigation', { name: 'Main' }).waitFor();
  await phone.getByRole('button', { name: 'Close menu' }).click();
  await phone.getByRole('heading', { name: 'Music phone · Spare' }).waitFor();
  const guest = await api({ action: 'join', code: host.code, name: 'Player', invite: host.lobby.invite });
  assert.ok(guest.key && !guest.waiting);
  await phone.getByRole('link', { name: 'Open music player' }).click();
  await phone.getByText('Waiting for the game', { exact: true }).waitFor();
  await phone.getByText('Room controls', { exact: true }).click();
  await phone.getByRole('button', { name: 'Start game' }).click();
  await tv.getByText(/turn the music phone face down/).waitFor();
  await phone.getByText('Room controls', { exact: true }).click();
  assert.equal(await tv.locator('.tile svg').count(), 0);
  const waiting = phone.getByText('Waiting for the flip', { exact: true });
  const enableMotion = phone.getByRole('button', { name: 'Enable motion', exact: true });
  await waiting.or(enableMotion).waitFor();
  if (await enableMotion.isVisible()) {
    await phone.evaluate(() => { DeviceOrientationEvent.requestPermission = async () => 'granted'; });
    await enableMotion.click();
  }
  await waiting.waitFor();
  assert.equal((await api({ ...input, action: 'state' })).phase, 'cue');
  await phone.waitForFunction(() => window.simulatedPlayer);
  assert.equal(await phone.evaluate(() => window.requestedVideo), undefined);
  await phone.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 179, gamma: 0 })));
  await phone.waitForFunction(() => window.requestedVideo);
  assert.equal((await api({ ...input, action: 'state' })).phase, 'cue');
  await phone.evaluate(() => window.simulatedPlayer.events.onStateChange({ data: 1 }));
  await tv.getByRole('heading', { name: 'Starting music' }).waitFor();
  await tv.getByRole('timer').waitFor();
  await phone.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 0, gamma: 0 })));
  await tv.getByText('Clock paused', { exact: true }).waitFor();
  await phone.evaluate(() => {
    window.simulatedPlayer.events.onReady({ target: window.simulatedPlayer });
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 179, gamma: 0 }));
  });
  await phone.waitForFunction(() => window.position === 17);
  await phone.evaluate(() => window.simulatedPlayer.events.onStateChange({ data: 1 }));
  await tv.getByText('Clock paused', { exact: true }).waitFor({ state: 'hidden' });
  // A locked Android screen must stop the player and the shared timer.
  await phone.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
  });
  await tv.getByText('Clock paused', { exact: true }).waitFor();
  await phone.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 179, gamma: 0 })));
  assert.equal(await phone.locator('#screen iframe').count(), 0);
  advanceTime += 45000;
  assert.ok((await api({ ...input, action: 'state' })).pausedMs > 0);
  await phone.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    window.position = null;
  });
  assert.equal(await phone.locator('#screen iframe').count(), 0);
  const controls = phone.getByText('Room controls', { exact: true });
  await controls.click();
  await phone.locator('#game').getByText('Clock paused', { exact: true }).waitFor();
  await controls.click();
  await phone.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 179, gamma: 0 })));
  await phone.waitForFunction(() => window.position === 17);
  await phone.evaluate(() => window.simulatedPlayer.events.onStateChange({ data: 1 }));
  await tv.getByText('Clock paused', { exact: true }).waitFor({ state: 'hidden' });
  advanceTime += 34000;
  await tv.getByRole('button', { name: 'Next player' }).waitFor();
  await phone.getByRole('button', { name: 'Next player', exact: true }).click();
  await tv.getByRole('button', { name: 'Next song' }).waitFor();
  const phoneNext = phone.getByRole('button', { name: 'Next song' });
  await phone.waitForFunction(() => !document.querySelector('#next-song').disabled);
  await phoneNext.click();
  await waiting.waitFor();
  assert.equal((await api({ ...input, action: 'state' })).round, 2);
  await phone.getByRole('link', { name: 'Back to room' }).click();
  await phone.getByRole('link', { name: 'Open music player' }).waitFor();
});

test('two phone QR cards route a decoded image to the armed face-down player', async t => {
  const { chromium } = require('playwright');
  const { startServer } = await import('../server/local.mjs');
  const server = startServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const viewport = { width: 393, height: 851 };
  const display = await browser.newPage({ viewport });
  const receiver = await browser.newPage({ viewport });
  await receiver.addInitScript(() => { if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = async () => 'granted'; });
  await receiver.route('https://www.youtube.com/**', route => route.fulfill({ body: '' }));
  await display.goto(base + 'deck.html?mode=youtube');
  await receiver.goto(base + 'scan-image.html');
  await receiver.locator('#scan-file').setInputFiles({
    name: 'music-qr.png', mimeType: 'image/png', buffer: await display.locator('#qr svg').screenshot(),
  });
  const player = receiver.frameLocator('#scan-playback iframe');
  await player.getByText('Waiting for the flip', { exact: true }).waitFor();
  assert.equal(new URL(receiver.url()).pathname, '/scan-image.html');
  assert.equal(await player.locator('#screen iframe:not([src*="/embed/?"])').count(), 0);
});
