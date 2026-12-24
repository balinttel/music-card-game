import { randomBytes } from 'node:crypto';
import { act, advance, check, createGame, view } from './game.mjs';

import { createLobby, lobbyAction, lobbyView, requestSeat } from './admission.mjs';

const ttl = 4 * 60 * 60 * 1000;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() {
  return Array.from(randomBytes(6), b => alphabet[b % 32]).join('');
}

// Single LAN process. Every submission is judged synchronously on receipt of
// the complete request. No callbacks or database writes between check and award.
export function rooms(clock = Date.now, { testing = false } = {}) {
  const games = new Map();
  function purge(now) {
    for (const [code, room] of games) if (room.expires <= now) games.delete(code);
  }
  const timer = setInterval(() => purge(clock()), 60000).unref();
  function snapshot(room, code, key, now) {
    const state = view(room.game, key);
    return { now, code, ...state, ...(key === room.game.host && state.phase === 'lobby' ? { lobby: lobbyView(room) } : {}) };
  }

  function request(input) {
    const now = clock();
    check(input && typeof input.action === 'string', 'Invalid room request.');
    const { action, code } = input;
    if (action === 'create') {
      purge(now);
      check(games.size < 64, 'Too many rooms. Close unused rooms first.');
      const lobby = createLobby(input.privacy);
      check(testing || (!input.computers && !input.practice && (input.difficulty === undefined || input.difficulty === 'medium')),
        'Computer players and difficulty settings are available in the playtest.');
      const game = createGame(input);
      let id;
      do { id = newCode(); } while (games.has(id));
      const room = { game, lobby, expires: now + ttl };
      games.set(id, room);
      return { key: game.host, ...snapshot(room, id, game.host, now) };
    }
    check(typeof code === 'string' && /^[A-Z2-9]{6}$/.test(code), 'Enter the six-character room code.');
    const room = games.get(code);
    check(room && room.expires > now, 'Room not found or expired.');
    const { game, lobby } = room;
    for (const [key, request] of lobby.waiting) if (request.expires <= now) lobby.waiting.delete(key);
    if (action === 'join') {
      const result = requestSeat(room, input, now);
      if (result.waiting) return { now, code, ...result };
      return { key: result.key, ...snapshot(room, code, result.key, now) };
    }
    if (action === 'state' && lobby.waiting.has(input.key)) return { now, code, waiting: true };
    if (action === 'leave' && lobby.waiting.delete(input.key)) return { closed: true };
    if (['lock', 'rotate', 'approve', 'decline'].includes(action)) {
      lobbyAction(room, input);
      return snapshot(room, code, input.key, now);
    }
    if (action === 'leave' && game.musicPhone && game.musicPhone.key === input.key) {
      game.musicPhone = null;
      return { closed: true };
    }
    if (action === 'leave') {
      const index = game.players.findIndex(player => player.key === input.key);
      check(index >= 0 && game.phase === 'lobby', 'The room already started.');
      game.players.splice(index, 1);
      return { closed: true };
    }
    if (action === 'close') {
      check(game.host === input.key, 'Only the host can close a room.');
      games.delete(code);
      return { closed: true };
    }
    advance(game, now);
    const key = act(game, input, now);
    if (action === 'start') lobby.waiting.clear();
    return snapshot(room, code, key, now);
  }
  return { request, stop: () => { clearInterval(timer); games.clear(); } };
}
