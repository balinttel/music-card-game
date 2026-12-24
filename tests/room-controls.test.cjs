const { test } = require('node:test');
const assert = require('node:assert/strict');

const options = { action: 'create', target: 5, seconds: 30, privacy: 'strict', provider: 'youtube', scanDelay: 0 };

async function openRoom(t) {
  const { rooms } = await import('../server/api.mjs');
  const { starterSongs: cards } = await import('../assets/starter.mjs');
  let now = 100;
  const { request, stop } = rooms(() => now);
  t.after(stop);
  const host = request({ ...options, cards: cards.slice(0, 5) });
  const send = (session, action, details) => ({ key: session.key, ...request({
    code: host.code, key: session.key, round: session.round, phase: session.phase, action, ...details,
  }) });
  function join(name, music = false) {
    return send(host, 'join', { name, music });
  }
  function approve(controller, name) {
    const current = send(controller, 'state');
    return send(controller, 'approve', { id: current.lobby.requests.find(request => request.name === name).id });
  }
  return { host, send, join, approve, advance: ms => { now += ms; } };
}

test('late joins wait for the next song and recovery preserves the same seat', async t => {
  const { host, send, join, approve, advance } = await openRoom(t);
  const ada = join('Ada');
  const bo = join('Bo');
  const radio = join('Radio', true);
  approve(host, 'Ada');
  approve(host, 'Bo');
  approve(host, 'Radio');
  let state = send(send(radio, 'state'), 'start');
  assert.equal(state.controller, true);
  assert.equal(state.players.length, 2);
  assert.ok(state.players.every(player => player.credits === 3));
  state = send(state, 'play');
  const adaTurn = send(ada, 'state');
  send(adaTurn, 'place', { slot: 0 });
  const late = join('Late');
  assert.equal(late.waiting, true);
  assert.throws(() => approve(bo, 'Late'), /requests|host/);
  approve(radio, 'Late');
  assert.equal(send(late, 'state').waitingForTurn, true);
  const same = send(ada, 'state');
  assert.equal(same.choice, 0);
  const recovery = join('Ada');
  const queued = send(radio, 'state').lobby.requests.find(request => request.name === 'Ada');
  assert.equal(queued.rejoin, true);
  assert.notEqual(queued.id, ada.key);
  approve(radio, 'Ada');
  assert.throws(() => send(ada, 'state'), /session/);
  assert.equal(send(recovery, 'state').choice, 0);
  assert.equal(send(recovery, 'state').players.length, 3);
  advance(31_000);
  state = send(radio, 'state');
  assert.equal(state.phase, 'steal');
  assert.ok(state.payload);
  assert.throws(() => send(send(late, 'state'), 'steal', { answers: { year: '2000' } }), /no steals/);
  state = send(state, 'next-player');
  assert.equal(state.phase, 'reveal');
  assert.equal(state.payload, undefined);
  state = send(state, 'next');
  assert.equal(state.round, 2);
  assert.equal(send(late, 'state').waitingForTurn, false);
});

for (const exactYear of [true, false]) {
  test('standard steals accept ' + (exactYear ? 'exact year alone' : 'title and artist together'), async () => {
    const { createGame, act, advance, seatPlayer, view } = await import('../server/game.mjs');
    const { starterSongs: cards } = await import('../assets/starter.mjs');
    const game = createGame({ ...options, cards: cards.slice(0, 4) });
    const active = seatPlayer(game, 'Active');
    const guest = seatPlayer(game, 'Guest');
    const musicKey = 'fixture-radio';
    game.musicPhone = { key: musicKey, name: 'Music' };
    const send = (key, action, details = {}) => act(game, { key, action, phase: game.phase, round: game.round, ...details }, 30_100);
    send(game.host, 'start');
    send(musicKey, 'play');
    const song = game.songs[0];
    send(active, 'place', { slot: song.year < game.seed.year ? 0 : 1 });
    advance(game, 60_200);
    assert.equal(game.phase, 'steal');
    assert.equal(view(game, musicKey).payload, song.payload);
    assert.throws(() => send(guest, 'steal', { answers: { title: song.title } }), /artist and title/i);
    const answers = exactYear ? { year: String(song.year) } : { title: song.title, artist: song.artist };
    send(guest, 'steal', { answers });
    assert.equal(game.phase, 'steal');
    assert.throws(() => send(active, 'next-player'), /host/);
    send(musicKey, 'next-player');
    assert.equal(game.phase, 'reveal');
    assert.equal(game.winner, 1);
    assert.equal(view(game, musicKey).payload, undefined);
  });
}
