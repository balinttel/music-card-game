const { test } = require('node:test');
const assert = require('node:assert/strict');

async function fixture(stealMode) {
  const { act, advance, createGame, seatPlayer, view } = await import('../server/game.mjs');
  const cards = Array.from({ length: 5 }, (_, index) => ({
    title: 'Test Track ' + index, artist: 'Test Artist ' + index,
    year: 1980 + index, youtubeId: 'Fixture' + String(index).padStart(4, '0'),
  }));
  const game = createGame({ cards, seconds: 30, target: 10, stealMode, provider: 'youtube', scanDelay: 0 });
  const active = seatPlayer(game, 'Alex');
  const guest = seatPlayer(game, 'Sam');
  const other = seatPlayer(game, 'Kim');
  const music = 'music-controller';
  game.musicPhone = { key: music, name: 'Music phone' };
  let now = 0;
  const send = (key, action, data = {}) => {
    advance(game, now);
    act(game, { key, action, round: game.round, phase: game.phase, ...data }, now);
    return view(game, key);
  };
  const host = game.host;
  send(host, 'start');
  send(music, 'music-playing', { payload: game.scanCode });
  const song = game.songs[0];
  const correctSlot = Number(game.seed.year < song.year);
  const answers = { year: String(song.year), title: song.title, artist: song.artist };
  return { active, guest, other, music, host, send, correctSlot, answers,
    deadline: () => { now = 30000; advance(game, now); } };
}

test('expiry pauses without closing placement or tipping. Reveal protects and flips a correctly placed card', async () => {
  const { active, guest, host, music, send, correctSlot, answers, deadline } = await fixture('race');
  deadline();
  assert.equal(send(host, 'state').phase, 'hold');
  assert.throws(() => send(guest, 'steal', { answers }), /wait for a steal/i);
  assert.throws(() => send(guest, 'reveal'), /host/);
  const pending = send(active, 'place', { slot: correctSlot, phase: 'turn' });
  assert.equal(pending.choice, correctSlot);
  assert.equal(pending.song, undefined);
  assert.equal(pending.players[0].timeline.length, 1);
  send(music, 'continue-round');
  send(guest, 'steal', { answers });
  send(active, 'tip', { answers });
  const reveal = send(host, 'reveal');
  assert.equal(reveal.challenger, 1);
  assert.equal(reveal.winner, 0);
  assert.equal(reveal.players[0].timeline[correctSlot].title, answers.title);
  assert.throws(() => send(guest, 'steal', { answers }), /wait for a steal/i);
});

test('the active player can win the race after expiry and every submitted steal costs a ticket', async () => {
  const { active, guest, other, host, send, correctSlot, answers, deadline } = await fixture('race');
  deadline();
  send(host, 'continue-round');
  send(active, 'tip', { answers });
  send(guest, 'steal', { answers });
  send(other, 'steal', { answers });
  send(active, 'place', { slot: correctSlot });
  const reveal = send(host, 'reveal');
  assert.equal(reveal.winner, 0);
  assert.equal(reveal.challenger, null);
  assert.deepEqual(reveal.players.slice(1).map(p => p.credits), [2, 2]);
});

test('take turns waits for the active player and gives one challenger at a time the floor', async () => {
  const { active, guest, other, host, send, answers, deadline } = await fixture('sequential');
  deadline();
  assert.equal(send(host, 'continue-round').stealsOpen, false);
  assert.throws(() => send(guest, 'claim-steal'), /wait for a steal/i);
  send(active, 'pass-tip');
  send(guest, 'claim-steal');
  assert.throws(() => send(other, 'claim-steal'), /already taking a steal/);
  send(guest, 'release-steal');
  send(other, 'claim-steal');
  send(other, 'steal', { answers });
  assert.equal(send(host, 'state').stealsClosed, true);
  assert.equal(send(host, 'reveal').winner, 2);
});

test('track ending closes the race and skip advances without awarding the pending card', async () => {
  const { active, guest, host, music, send, correctSlot, answers, deadline } = await fixture('race');
  deadline();
  send(active, 'place', { slot: correctSlot });
  const { scanCode } = send(music, 'continue-round');
  const stopped = send(music, 'music-ended', { payload: scanCode });
  assert.equal(stopped.stealsClosed, true);
  assert.throws(() => send(guest, 'steal', { answers }), /closed/);
  const next = send(music, 'skip-player');
  assert.equal(next.turn, 1);
  assert.equal(next.round, 2);
  assert.equal(next.players[0].timeline.length, 1);
  assert.equal(next.song, undefined);
});

test('reveal at zero settles a placement without opening steals', async () => {
  const { active, host, send, correctSlot, deadline } = await fixture('race');
  deadline();
  send(active, 'place', { slot: correctSlot });
  assert.equal(send(host, 'reveal').winner, 0);
});

test('music phone pauses at zero, resumes from the bookmark, and confirms skipping', async t => {
  const { chromium } = require('playwright');
  const { startServer } = await import('../server/local.mjs');
  let now = Date.now();
  const server = startServer(() => now, { testing: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.MYSTER_CHROME_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 393, height: 850 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(8000);
  const post = async body => {
    const response = await fetch(base + 'api/room', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, 200, data.error);
    return data;
  };
  const cards = [1970, 1986, 1999, 2010].map((year, i) => ({
    year, title: 'Fixture ' + i, artist: 'Example', youtubeId: 'Fixture' + String(i).padStart(4, '0'),
  }));
  const { code, key } = await post({
    action: 'create', cards, provider: 'youtube', stealMode: 'race', privacy: 'friends',
    target: 10, seconds: 30, scanDelay: 0,
  });
  const hostState = () => post({ code, key, action: 'state' });
  await post({ code, action: 'join', name: 'Alex' });
  await post({ code, action: 'join', name: 'Sam' });
  const music = await post({ code, action: 'join', name: 'Music', music: true });
  const lobby = await hostState();
  await post({ code, key, action: 'approve', id: lobby.lobby.requests[0].id });
  await post({ code, key, action: 'start', phase: 'lobby', round: 0 });
  await page.route('https://www.youtube.com/**', route => {
    if (!route.request().url().endsWith('/iframe_api')) return route.fulfill({ body: '' });
    return route.fulfill({ contentType: 'text/javascript', body: `
      window.YT = { PlayerState: { PLAYING: 1, ENDED: 0 }, Player: class {
        constructor(frame, {events}) {
          this.events = events;
          this.frame = frame;
          window.player = this;
          queueMicrotask(() => events.onReady({target: this}));
        }
        getCurrentTime() { return 23.7; }
        destroy() {}
        loadVideoById(id, position) { window.position = position; }
        playVideo() { window.position = Number(new URL(this.frame.src).searchParams.get('start')); }
      }};
      window.onYouTubeIframeAPIReady();` });
  });
  await page.addInitScript(({ code, key }) => {
    sessionStorage.setItem('myster.party.phone', JSON.stringify({ code, key }));
    DeviceOrientationEvent.requestPermission = async () => 'granted';
  }, { code, key: music.key });
  await page.goto(base + 'youtube.html?room-playback=1');
  const tilt = beta => page.evaluate(beta => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta, gamma: 0 })), beta);
  await page.getByRole('button', { name: 'Enable motion' }).click();
  await page.waitForFunction(() => window.player);
  await tilt(179);
  await page.waitForFunction(() => window.position === 0);
  await page.evaluate(() => window.player.events.onStateChange({ data: 1 }));
  await page.getByRole('button', { name: 'Reveal', exact: true }).waitFor();
  now += 31000;
  const resume = page.getByRole('button', { name: 'Continue', exact: true });
  await resume.waitFor();
  assert.equal(await page.locator('#screen iframe').count(), 0);
  await tilt(179);
  assert.equal(await page.locator('#screen iframe').count(), 0);
  const skip = page.getByRole('button', { name: 'Skip to next player', exact: true });
  await skip.click();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  assert.equal((await hostState()).round, 1);
  await resume.click();
  await page.waitForFunction(() => window.position === 23);
  await page.evaluate(() => window.player.events.onStateChange({ data: 1 }));
  assert.equal((await hostState()).phase, 'steal');
  await skip.click();
  await page.getByRole('button', { name: 'Skip turn', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('.music-round-toolbar [data-room-focus="skip-player"]'));
  assert.equal((await hostState()).round, 2);
});
