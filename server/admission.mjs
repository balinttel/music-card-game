import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { canControlRoom, check, cleanJoinName, seatPlayer, validJoinName } from './game.mjs';

const newInvite = () => randomBytes(24).toString('base64url');
const requestLifetime = 2 * 60 * 1000;

export function createLobby(privacy = 'private') {
  check(['private', 'strict', 'friends'].includes(privacy), 'Choose a room privacy setting.');
  return { privacy, invite: newInvite(), locked: false, waiting: new Map() };
}

export function requestSeat(room, { name, invite, music = false }, now) {
  const { lobby, game } = room;
  check(!lobby.locked, 'The host has locked this lobby.');
  check(!game.practice, 'This game has already started.');
  check(typeof music === 'boolean' && (!music || game.provider), 'This room does not support a dedicated music phone.');
  const clean = cleanJoinName(name);
  const existing = music
    ? game.musicPhone?.name.toLowerCase() === clean.toLowerCase() && game.musicPhone
    : game.players.find(player => !player.computer && player.name.toLowerCase() === clean.toLowerCase());
  if (!existing) validJoinName(game, clean, music);
  const invited = typeof invite === 'string' && /^[\w-]{32}$/.test(invite) &&
    timingSafeEqual(Buffer.from(invite), Buffer.from(lobby.invite));
  if (!existing && !music && (lobby.privacy === 'friends' || (lobby.privacy === 'private' && invited))) {
    return { key: seatPlayer(game, clean) };
  }
  check(lobby.waiting.size < 20, 'The join queue is full. Try again shortly.');
  check(![...lobby.waiting.values()].some(p => p.name.toLowerCase() === clean.toLowerCase()), 'That name is waiting for approval.');
  const key = randomUUID();
  lobby.waiting.set(key, { id: randomUUID(), name: clean, ...(music ? { music } : {}), ...(existing ? { rejoinKey: existing.key } : {}), expires: now + requestLifetime });
  return { key, waiting: true };
}

export function lobbyAction(room, input) {
  const { game, lobby } = room;
  check(canControlRoom(game, input.key), 'Only the host or music phone can manage admission.');
  if (input.action === 'lock') {
    check(typeof input.locked === 'boolean', 'Choose whether the lobby is locked.');
    lobby.locked = input.locked;
    if (lobby.locked) lobby.waiting.clear();
  } else if (input.action === 'rotate') {
    lobby.invite = newInvite();
    lobby.waiting.clear();
  } else {
    const entry = [...lobby.waiting].find(([, p]) => p.id === input.id);
    check(entry, 'This join request has ended.');
    const [key, { name, music, rejoinKey }] = entry;
    if (input.action === 'approve') {
      if (rejoinKey) {
        const player = music ? game.musicPhone : game.players.find(candidate => candidate.key === rejoinKey);
        check(player?.key === rejoinKey, 'This seat has changed. Ask the player to try again.');
        if (game.musicKey === player.key) game.musicKey = key;
        player.key = key;
      } else if (music) game.musicPhone = { key, name: validJoinName(game, name, true) };
      else seatPlayer(game, name, key);
    }
    lobby.waiting.delete(key);
  }
}

export function lobbyView(room) {
  const { privacy, invite, locked, waiting } = room.lobby;
  return {
    privacy, locked,
    ...(locked || privacy === 'friends' ? {} : { invite }),
    requests: [...waiting.values()].map(({ id, name, music, rejoinKey }) => ({ id, name, ...(music ? { music } : {}), ...(rejoinKey ? { rejoin: true } : {}) })),
  };
}
