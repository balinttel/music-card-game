const { test } = require('node:test');
const assert = require('node:assert/strict');

async function fixture(stealMode, options = {}) {
  const { act, advance, createGame, seatPlayer, view } = await import('../server/game.mjs');
  const cards = Array.from({ length: 5 }, (_, index) => ({
    title: 'Test Track ' + index, artist: 'Test Artist ' + index,
    year: 1980 + index, youtubeId: 'Fixture' + String(index).padStart(4, '0'),
  }));
  const game = createGame({ cards, seconds: 30, target: 10, stealMode, provider: 'youtube', scanDelay: 0, ...options });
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
    deadline: () => { now = game.seconds * 1000; advance(game, now); } };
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

const approvalSettings = {
  seconds: 45, target: 8, cardRule: 'none', spending: 'win', tipRule: 'standard',
  skipStealApproval: true, spelling: 'relaxed',
};

test('with default review settings a wrong tip still requires giving up, and full steals only spend on a win', async () => {
  const { host, active, guest, other, send, answers, deadline } = await fixture('sequential', approvalSettings);
  deadline();
  send(host, 'continue-round');
  const wrong = send(active, 'tip', { answers: { title: 'Wrong track' } });
  assert.equal(wrong.stealsOpen, false);
  assert.equal(wrong.activeCanPass, true);
  send(active, 'pass-tip');
  send(guest, 'claim-steal');
  send(guest, 'steal', { answers: { artist: answers.artist } });
  send(other, 'claim-steal');
  send(other, 'steal', { answers: { year: answers.year } });
  const result = send(host, 'reveal');
  assert.equal(result.stealDecision.status, 'approved');
  assert.equal(result.stealDecision.index, 2);
  assert.equal(result.stealDecision.partial, false);
  assert.equal(result.winner, null);
  assert.deepEqual(result.players.map(p => p.credits), [3, 3, 3]);
});

test('with manual approval enabled a full steal can be declined without charging the winner', async () => {
  const options = { ...approvalSettings, skipStealApproval: false };
  const { host, guest, music, send, answers, deadline } = await fixture('race', options);
  deadline();
  send(host, 'continue-round');
  send(guest, 'steal', { answers });
  const review = send(host, 'reveal');
  assert.equal(review.stealDecision.status, 'pending');
  assert.equal(review.players[1].credits, 3);
  assert.throws(() => send(host, 'next'), /reviewing/);
  assert.throws(() => send(guest, 'approve-steal', { reviewId: review.reviewId }), /host/);
  assert.equal(send(guest, 'state').reviewId, undefined);
  const decision = send(music, 'decline-steal', { reviewId: review.reviewId });
  assert.equal(decision.stealDecision.status, 'declined');
  assert.equal(decision.players[1].credits, 3);
  assert.throws(() => send(host, 'approve-steal', { reviewId: review.reviewId }), /changed/);
});

test('partial steals always need approval and may place an unclaimed card in a valid gap', async () => {
  const { host, guest, send, correctSlot, answers, deadline } = await fixture('race', approvalSettings);
  deadline();
  send(host, 'continue-round');
  send(guest, 'steal', { answers: { title: answers.title } });
  const review = send(host, 'reveal');
  assert.deepEqual(review.stealDecision.hits, ['title']);
  assert.equal(review.stealDecision.partial, true);
  assert.equal(review.stealDecision.status, 'pending');
  assert.throws(() => send(host, 'approve-steal', { reviewId: review.reviewId, slot: 2 }), /fits the release year/);
  const result = send(host, 'approve-steal', { reviewId: review.reviewId, slot: correctSlot });
  assert.equal(result.winner, 1);
  assert.equal(result.players[1].timeline[correctSlot].title, answers.title);
  assert.equal(result.players[1].credits, 3);
});

test('an approved partial steal cannot take the active player’s correctly placed card', async () => {
  const { host, active, guest, send, correctSlot, answers, deadline } = await fixture('race', approvalSettings);
  deadline();
  send(active, 'place', { slot: correctSlot });
  send(host, 'continue-round');
  send(guest, 'steal', { answers: { artist: answers.artist } });
  const review = send(host, 'reveal');
  assert.equal(review.stealDecision.manualPlacement, false);
  assert.throws(() => send(host, 'approve-steal', { reviewId: review.reviewId, slot: correctSlot }), /already placed/);
  assert.equal(send(host, 'approve-steal', { reviewId: review.reviewId }).winner, 0);
});

test('on-turn tip uses the standard matching rule including the exact year', async () => {
  const { host, active, guest, send, answers, deadline } = await fixture('race', approvalSettings);
  deadline();
  send(host, 'continue-round');
  send(active, 'tip', { answers: { year: answers.year } });
  send(guest, 'steal', { answers });
  const result = send(host, 'reveal');
  assert.equal(result.stealDecision.status, 'defended');
  assert.equal(result.players[0].credits, 4);
  assert.equal(result.players[1].credits, 3);
});

test('a timeline placement awards the card without awarding a steal credit', async () => {
  const { host, active, correctSlot, send, deadline } = await fixture('sequential', approvalSettings);
  deadline();
  send(active, 'place', { slot: correctSlot });
  const result = send(host, 'reveal');
  assert.equal(result.winner, 0);
  assert.equal(result.players[0].timeline.length, 2);
  assert.equal(result.players[0].credits, 3);
});

test('a sequential triple wins a wrongly placed card over a credit-only answer', async () => {
  const { host, active, guest, other, correctSlot, send, answers, deadline } = await fixture('sequential', approvalSettings);
  deadline();
  send(active, 'place', { slot: 1 - correctSlot });
  send(active, 'pass-tip');
  send(host, 'continue-round');
  send(guest, 'claim-steal');
  send(guest, 'steal', { answers: { year: answers.year } });
  assert.equal(send(host, 'state').stealsOpen, true);
  send(other, 'claim-steal');
  send(other, 'steal', { answers });
  const result = send(host, 'reveal');
  assert.equal(result.winner, 2);
  assert.equal(result.challenger, 2);
  assert.equal(result.players[2].timeline.length, 2);
  assert.equal(result.stealDecision.cardRecipient, 2);
});

test('a sequential triple earns a credit but cannot take a correctly placed card', async () => {
  const { host, active, guest, correctSlot, send, answers, deadline } = await fixture('sequential', {
    ...approvalSettings, spending: 'keep', skipStealApproval: false,
  });
  deadline();
  send(active, 'place', { slot: correctSlot });
  send(active, 'pass-tip');
  send(host, 'continue-round');
  send(guest, 'claim-steal');
  send(guest, 'steal', { answers });
  const review = send(host, 'reveal');
  assert.equal(review.stealDecision.cardRecipient, 0);
  const result = send(host, 'approve-steal', { reviewId: review.reviewId });
  assert.equal(result.winner, 0);
  assert.equal(result.players[0].credits, 3);
  assert.equal(result.players[1].credits, 4);
});

test('competition does not award a wrongly placed card on a triple by default', async () => {
  const { host, active, guest, correctSlot, send, answers, deadline } = await fixture('race', approvalSettings);
  deadline();
  send(active, 'place', { slot: 1 - correctSlot });
  send(host, 'continue-round');
  send(guest, 'steal', { answers });
  const result = send(host, 'reveal');
  assert.equal(result.winner, null);
  assert.equal(result.challenger, 1);
  assert.equal(result.stealDecision.cardRecipient, null);
  assert.equal(result.players[1].timeline.length, 1);
});

test('new rooms deal distinct eligible starting cards and take them out of play', async () => {
  const { createGame, seatPlayer, act, view } = await import('../server/game.mjs');
  const years = [1900, 1950, 2026, 1976, 1983, 1991, 2007, 2015];
  const cards = years.map((year, i) => ({
    title: 'Draft fixture ' + i, artist: 'Test artist', year,
    youtubeId: 'Fixture' + String(i).padStart(4, '0'),
  }));
  const config = { cards, provider: 'youtube', seconds: 45, target: 8, uniqueStarters: true, stealMode: 'race' };
  const game = createGame(config);
  const keys = ['Alex', 'Sam', 'Kim'].map(name => seatPlayer(game, name));
  const send = (key, action) => act(game, { key, action, phase: game.phase, round: game.round }, 0);
  assert.deepEqual(view(game, keys[0]).players.map(player => player.timeline.length), [0, 0, 0]);
  send(game.host, 'start');
  const first = game.players.map(player => player.timeline[0]);
  assert.equal(new Set(first.map(card => card.title)).size, 3);
  assert.ok(first.every(card => ![1900, 1950, 2026].includes(card.year)));
  assert.equal(game.songs.length, cards.length - 3);
  assert.ok(first.every(card => !game.songs.some(song => song.title === card.title)));
  assert.ok([1900, 1950, 2026].every(year => game.songs.some(song => song.year === year)));

  const playing = game.songs[0].payload;
  const late = seatPlayer(game, 'Jo');
  const lateCard = view(game, late).players[3].timeline[0];
  assert.ok(![1900, 1950, 2026].includes(lateCard.year));
  assert.ok(first.every(card => card.title !== lateCard.title));
  assert.ok(!game.songs.some(song => song.title === lateCard.title));
  assert.equal(game.songs[0].payload, playing);
  assert.equal(view(game, late).waitingForTurn, true);

  game.phase = 'finished';
  send(game.host, 'again');
  const replay = game.players.map(player => player.timeline[0]);
  assert.equal(new Set(replay.map(card => card.title)).size, 4);
  assert.ok(replay.every(card => ![1900, 1950, 2026].includes(card.year)));
  assert.equal(game.songs.length, cards.length - 4);
  assert.throws(() => createGame({ ...config, cards: cards.slice(0, 4) }), /each player needs a different starting card/i);
});
