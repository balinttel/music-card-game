import { planOpponents } from './opponents.mjs';
import { matches } from './matching.mjs';
import { randomUUID } from 'node:crypto';
import { playableMix } from '../assets/deck-mix.mjs';
import { cardPayload, normalizeCard, shuffled } from '../assets/cards.mjs';

export class GameError extends Error {}
export function check(ok, message) {
  if (!ok) throw new GameError(message);
}
const answer = ({ year, title, artist, artistType, featuredArtists }) => ({
  year, title, artist, ...(artistType ? { artistType } : {}), ...(featuredArtists ? { featuredArtists } : {}),
});
const fields = ['title', 'artist', 'year'];
export const canControlRoom = (game, key) => Boolean(key && (key === game.host || key === game.musicPhone?.key));

// Only a room's chosen cards enter the game. Never copy a library, PIN or backup.
export function createGame({ cards, seconds, target, required, stealRule = required === undefined ? 'standard' : 'legacy',
  spending = 'submit', cardRule = stealRule === 'standard' ? 'winner' : 'miss-year', tipRule = 'either', spelling = 'standard',
  stealMode, skipStealApproval, uniqueStarters = false, practice = false, computers = 0, difficulty = 'medium', scanDelay = 3, provider }) {
  check(typeof practice === 'boolean' && Number.isInteger(computers) && computers >= (practice ? 1 : 0) && computers <= 4,
    'Choose up to four computer players.');
  check(Number.isInteger(scanDelay) && scanDelay >= 0 && scanDelay <= 10, 'Choose a scan delay of 0 to 10 seconds.');
  check(['easy', 'medium', 'hard'].includes(difficulty), 'Choose a difficulty.');
  check(['strict', 'standard', 'relaxed'].includes(spelling), 'Unknown spelling rule.');
  check(['submit', 'win', 'keep'].includes(spending), 'Unknown steal rule.');
  check(['standard', 'custom', 'legacy'].includes(stealRule), 'Choose a steal rule.');
  check(stealMode === undefined || ['sequential', 'race'].includes(stealMode), 'Choose a steal mode.');
  check(skipStealApproval === undefined || (stealMode && typeof skipStealApproval === 'boolean'),
    'Choose whether to skip steal approval.');
  check(typeof uniqueStarters === 'boolean', 'Unknown starting card rule.');
  if (stealMode === 'race' && skipStealApproval === undefined) spending = 'submit';
  if (stealRule === 'standard') required = fields;
  check(Array.isArray(required) && required.length > 0 && required.length <= 3 &&
    new Set(required).size === required.length && required.every(f => fields.includes(f)), 'Pick at least one steal field.');
  check(['winner', 'miss-year', 'none', 'any-year', 'miss'].includes(cardRule), 'Unknown card rule.');
  check(['either', 'title', 'artist', 'both', 'standard'].includes(tipRule), 'Unknown tips rule.');
  check([30, 40, 45, 50, 60, 75, 90].includes(seconds), 'Choose a turn length of 30, 40, 45, 50, 60, 75 or 90 seconds.');
  check(provider === undefined || ['youtube', 'qrsong'].includes(provider), 'Choose YouTube or QRSong.');
  check(Number.isInteger(target) && target >= 5 && target <= 17, 'Choose a goal of 5 to 17 cards.');
  check(Array.isArray(cards) && cards.length >= 2, 'Choose at least two playable songs.');
  const mode = provider ?? 'qrsong';
  const tracks = cards.map(item => {
    try { return normalizeCard(item); }
    catch { throw new GameError('Check the song data in this deck.'); }
  });
  const playable = playableMix([{ cards: tracks }], mode);
  check(playable.length >= 2, mode === 'youtube'
    ? 'Choose at least two different songs with YouTube video IDs.'
    : 'Choose at least two different Spotify or QRSong songs.');
  const deck = shuffled(playable.map(card => ({ ...answer(card), payload: cardPayload(card, mode) })));
  const [seed, ...songs] = deck;
  const game = {
    practice, computers, difficulty, provider, host: randomUUID(), seconds, scanDelay, target, required, stealRule, stealMode, skipStealApproval, spending, cardRule, tipRule, spelling, phase: 'lobby',
    ...(uniqueStarters ? { starterDeck: deck, songs: deck.slice() } : { songs, seed: answer(seed) }),
    players: [], turn: 0, round: 0, until: 0, guesses: {}, winner: null,
  };
  if (uniqueStarters) requireStarterCapacity(game, Math.max(2, computers + 1));
  if (practice) {
    seatPlayer(game, 'You');
    start(game);
  }
  return game;
}

function eligibleStarters(game, songs = game.starterDeck) {
  const earliest = Math.min(...game.starterDeck.map(card => card.year));
  return songs.filter(card => card.year !== earliest && card.year !== 1950 && card.year !== 2026);
}

function requireStarterCapacity(game, players) {
  check(game.starterDeck.length > players && eligibleStarters(game).length >= players,
    'Choose more songs. Each player needs a different starting card, with at least one song left to play.');
}

function dealStartingCards(game) {
  requireStarterCapacity(game, game.players.length);
  const starters = shuffled(eligibleStarters(game)).slice(0, game.players.length);
  const dealt = new Set(starters.map(card => card.payload));
  const previous = game.starterDeck.find(card => card.payload === game.firstSong);
  game.songs = shuffled(game.starterDeck.filter(card => !dealt.has(card.payload)), previous);
  game.firstSong = game.songs[0]?.payload;
  game.players.forEach((player, index) => { player.timeline = [answer(starters[index])]; });
}

function lateStartingCards(game) {
  // Leave at least one future song for the new player to join on.
  const future = game.songs.slice(game.round);
  return future.length > 1 ? eligibleStarters(game, future) : [];
}

function start(game) {
  check(game.players.length && game.players.length + (game.computers ?? 0) >= 2, 'Wait for two players to join.');
  check(game.players.length + (game.computers ?? 0) <= 10, 'The room is full.');
  const computers = game.computers ?? 0;
  if (game.starterDeck) requireStarterCapacity(game, game.players.length + computers);
  let number = 1;
  for (let i = 0; i < computers; i++) {
    let name;
    do { name = 'Computer ' + number++; } while (game.players.some(p => p.name.toLowerCase() === name.toLowerCase()));
    addSeat(game, name, randomUUID(), true);
  }
  if (game.starterDeck) dealStartingCards(game);
  cue(game);
}

function cue(game) {
  game.phase = 'cue';
  game.tasks = [];
  game.round++;
  game.guesses = {};
  game.attempts = [];
  game.result = null;
  game.partial = null;
  game.stealWinner = null;
  game.stealClaim = null;
  game.stealsClosed = false;
  game.passed = false;
  game.activeFirst = false;
  game.activeHits = [];
  game.trackEnded = false;
  game.cursor = null;
  game.scanRound = false;
  game.scanCode = game.provider === 'youtube' ? 'myster-song:' + randomUUID() : null;
  game.scanAccepted = false;
  game.musicClock = false;
  game.musicPause = null;
  game.tipped = false;
  game.quiet = {};
  game.missed = false;
  game.placed = false;
  game.challenger = null;
  game.bonus = false;
  game.winner = null;
  game.until = 0;
}

function cardRecipient(game, challenger) {
  if (game.stealMode && game.placed) return game.turn;
  if (challenger !== null) {
    if (usesStealApproval(game) && game.stealMode === 'sequential') {
      return canStealMissedCard(game, game.guesses[challenger]) ? challenger : null;
    }
    if (game.cardRule === 'winner') return challenger;
    const exact = game.guesses[challenger].includes('year');
    const takeMiss = !game.placed && (game.cardRule === 'miss' || game.cardRule === 'miss-year' && exact);
    if (takeMiss || game.cardRule === 'any-year' && exact) return challenger;
  }
  return game.placed ? game.turn : null;
}

// Snapshot after submission costs and quiet guesses, before awarding this song.
// Rejudging always recomputes from here, including a change of card recipient.
const usesStealApproval = game => game.skipStealApproval !== undefined;
const canStealMissedCard = (game, hits) =>
  !game.placed && Object.hasOwn(game.guesses, game.turn) && fields.every(field => hits.includes(field));

function finish(game, challenger = null, allowSteal = true) {
  let decision;
  if (allowSteal && usesStealApproval(game) && !game.activeFirst) {
    // In take-turns mode a card-winning answer takes priority over an earlier
    // credit-only answer. Keep placement correctness private until Reveal.
    if (game.stealMode === 'sequential') {
      challenger = game.attempts.find(attempt => canStealMissedCard(game, attempt.hits))?.index ?? challenger;
    }
    const partial = challenger === null && game.attempts.find(attempt =>
      attempt.hits.length === 1 && ['artist', 'title'].includes(attempt.hits[0]));
    if (challenger !== null || partial) {
      const index = challenger ?? partial.index;
      decision = {
        index, partial: Boolean(partial),
        status: partial || !game.skipStealApproval ? 'pending' : 'approved',
      };
    }
  }
  if (allowSteal && usesStealApproval(game) && game.activeFirst && game.attempts.length) {
    decision = { index: game.turn, partial: false, status: 'defended' };
  }
  if (decision?.status === 'pending') challenger = null;
  game.result = {
    original: challenger, bonus: game.bonus, decision,
    scores: game.players.map(p => ({ credits: p.credits, timeline: p.timeline.slice() })),
    reviewable: !usesStealApproval(game) && game.stealMode !== 'race' && !game.activeFirst && game.attempts.some(a => a.index !== challenger && a.canAward),
  };
  settle(game, challenger);
}

function settle(game, challenger, placement = null) {
  const result = game.result;
  game.players.forEach((p, i) => {
    p.credits = result.scores[i].credits;
    p.timeline = result.scores[i].timeline.slice();
  });
  game.challenger = challenger;
  game.bonus = challenger === null && result.bonus;
  game.winner = placement !== null ? challenger : cardRecipient(game, result.decision?.partial ? null : challenger);
  if (game.bonus) game.players[game.turn].credits++;
  if (challenger !== null) {
    const player = game.players[challenger];
    if (game.spending === 'win') player.credits--;
    player.credits++;
  }
  if (game.winner !== null) {
    const timeline = game.players[game.winner].timeline;
    const card = answer(game.songs[game.round - 1]);
    if (placement !== null) {
      timeline.splice(placement, 0, card);
    } else if (game.stealMode && game.winner === game.turn && game.placed) {
      timeline.splice(game.guesses[game.turn], 0, card);
    } else {
      timeline.push(card);
      timeline.sort((a, b) => a.year - b.year);
    }
  }
  const end = game.round === game.songs.length || game.players.some(p => p.timeline.length >= game.target);
  // Do not reveal secret scores until a disputed winning card is confirmed.
  result.confirm = end && result.reviewable;
  result.id = randomUUID();
  game.phase = end && !result.confirm && result.decision?.status !== 'pending' ? 'finished' : 'reveal';
  game.until = 0;
  game.musicPause = null;
}

function correct(game, slot) {
  const line = game.players[game.turn].timeline;
  const { year } = game.songs[game.round - 1];
  return (slot === 0 || line[slot - 1].year <= year) && (slot === line.length || year <= line[slot].year);
}

const inRound = (game, i) => (game.players[i]?.joinedRound ?? -1) < game.round;
const canSteal = (game, i) => i !== game.turn && inRound(game, i) && game.players[i]?.credits > 0;
const manualSteals = game => game.stealRule === 'standard' || game.stealRule === 'custom';
const startingSteals = game => game.stealMode || manualSteals(game) ? 3 : 0;
function winsSteal(game, hits) {
  return game.stealRule === 'standard'
    ? hits.includes('year') || hits.includes('artist') && hits.includes('title')
    : game.required.every(field => hits.includes(field));
}

function pending(game) {
  return (!game.missed && !game.tipped) ||
    game.players.some((_, i) => canSteal(game, i) && !Object.hasOwn(game.guesses, i));
}

function startTurn(game, at) {
  game.phase = 'turn';
  game.until = at + game.seconds * 1000;
  if (game.computers) game.tasks = planOpponents(game, at);
}

function resumeMusicClock(game, now) {
  game.until = now + game.musicPause.remaining;
  const elapsed = now - game.musicPause.at;
  for (const task of game.tasks) task.at += elapsed;
  game.musicPause = null;
}

function canRestartTimer(game) {
  return game.scanRound && (game.phase === 'lead-in' || (game.phase === 'turn' &&
    !Object.keys(game.guesses).length && !Object.keys(game.quiet).length));
}

const acceptingSteals = game => game.phase === 'steal' && !game.stealsClosed &&
  (game.stealMode !== 'sequential' || game.passed ||
    (!usesStealApproval(game) && game.tipped));

function holdTurn(game) {
  game.phase = 'hold';
  game.until = 0;
  game.tasks = [];
  game.musicPause = null;
}

function overtime(game) {
  game.missed = !Object.hasOwn(game.guesses, game.turn);
  if (!manualSteals(game) && (game.bonus || !pending(game))) return finish(game);
  game.phase = 'steal';
  game.balances = game.players.map(p => p.credits);
  game.tasks = game.computers ? planOpponents(game, game.until) : [];
  game.until = 0;
}

// Transitions are anchored to server deadlines, even if all browsers sleep through them.
export function advance(game, now) {
  if (game.musicPause) return;
  if (game.phase === 'lead-in' && now >= game.until) startTurn(game, game.until);
  while (game.phase === 'turn' || game.phase === 'steal') {
    const task = game.tasks?.[0];
    if (task && task.at <= now && (game.phase === 'steal' || task.at < game.until)) {
      game.tasks.shift();
      if (game.stealMode && task.action === 'steal' &&
          (!acceptingSteals(game) || game.stealClaim !== null || Object.hasOwn(game.guesses, task.index))) continue;
      act(game, { ...task, phase: game.phase, round: game.round, key: game.players[task.index].key }, task.at);
    } else if (game.phase === 'steal' || now < game.until) return;
    else if (game.stealMode) holdTurn(game);
    else overtime(game);
  }
}

export function cleanJoinName(name) {
  check(typeof name === 'string' && name.length <= 18 && name.trim().length > 0 &&
    !/[\p{Cc}\p{Cf}]/u.test(name), 'Use a name with 1 to 18 characters.');
  return name.trim();
}

export function validJoinName(game, name, music = false) {
  const clean = cleanJoinName(name);
  check(!game.practice || game.phase === 'lobby', 'This game has already started.');
  if (music) {
    check(game.phase !== 'finished', 'This game has already finished.');
    check(!game.musicPhone, 'A music phone already joined.');
  } else {
    check(game.phase !== 'finished', 'This game has already finished.');
    const reserved = game.phase === 'lobby' ? game.computers ?? 0 : 0;
    check(game.players.length < 10 - reserved, 'This room is full.');
    if (game.starterDeck) {
      if (game.phase === 'lobby') requireStarterCapacity(game, game.players.length + reserved + 1);
      else check(lateStartingCards(game).length, 'No eligible starting card and future song remain for a new seat.');
    }
  }
  check(!game.players.some(p => p.name.toLowerCase() === clean.toLowerCase()), 'Choose another name.');
  return clean;
}

export function seatPlayer(game, name, key = randomUUID()) {
  return addSeat(game, validJoinName(game, name), key, false);
}

function addSeat(game, name, key, computer) {
  const credits = startingSteals(game);
  const late = game.phase !== 'lobby';
  let timeline = game.seed ? [game.seed] : [];
  if (game.starterDeck && late) {
    const [starter] = shuffled(lateStartingCards(game));
    timeline = [answer(starter)];
    game.songs = game.songs.filter(card => card.payload !== starter.payload);
  }
  game.players.push({ name, key, computer, timeline, credits, dots: 0, ...(late ? { joinedRound: game.round } : {}) });
  if (game.phase === 'steal') game.balances.push(credits);
  if (game.phase === 'reveal') game.result.scores.push({ credits, timeline: timeline.slice() });
  return key;
}

export function act(game, input, now) {
  const { action, name, slot } = input;
  if (action === 'join') {
    return seatPlayer(game, name);
  }
  const host = game.host === input.key;
  const controller = canControlRoom(game, input.key);
  const dedicatedMusic = Boolean(game.musicPhone && game.musicPhone.key === input.key);
  const me = host && game.practice ? 0 : game.players.findIndex(p => p.key === input.key);
  check(host || dedicatedMusic || me >= 0, 'This session has ended.');
  if (action === 'state') return input.key;
  if (game.provider === 'youtube' && ['scan-play', 'music-playing', 'music-paused', 'music-ended', 'music-next'].includes(action)) {
    check(dedicatedMusic, 'Only the assigned music phone can do this.');
    check(game.round === input.round && game.scanCode && game.scanCode === input.payload, 'This song has changed.');
    if (action === 'music-next') {
      check(game.phase === 'reveal' && game.result.decision?.status !== 'pending' && !game.result.confirm && (!game.result.reviewable || manualSteals(game) && input.reviewId === game.result.id), 'Wait for the host to finish this round.');
      game.turn = (game.turn + 1) % game.players.length;
      cue(game);
    } else if (action === 'scan-play') {
      // Older playtest clients can complete their existing song handoff.
      check(['cue', 'lead-in', 'turn'].includes(game.phase), 'This turn has changed.');
      game.scanAccepted = true;
    } else if (action === 'music-ended') {
      if (game.stealMode && ['cue', 'lead-in', 'turn', 'hold', 'steal'].includes(game.phase)) {
        game.trackEnded = true;
        if (game.stealMode === 'race') game.stealsClosed = true;
        if (['cue', 'lead-in', 'turn'].includes(game.phase)) holdTurn(game);
      }
    } else if (action === 'music-paused') {
      if (game.musicClock && !game.musicPause && ['lead-in', 'turn'].includes(game.phase)) {
        game.musicPause = { at: now, remaining: game.until - now };
      }
    } else if (game.phase === 'cue') {
      game.musicClock = true;
      game.scanRound = true;
      const delay = game.scanDelay ?? 3;
      if (delay === 0) startTurn(game, now);
      else {
        game.phase = 'lead-in';
        game.until = now + delay * 1000;
      }
    } else if (game.musicPause) {
      resumeMusicClock(game, now);
    }
    return input.key;
  }
  const crossedDeadline = (action === 'tip' || action === 'quiet') && input.phase === 'turn' && game.phase === 'steal';
  const closedWindow = ['next-player', 'end-steals'].includes(action) && game.phase === 'steal' && input.phase === 'turn';
  const crossedLeadIn = action === 'restart-timer' && input.phase === 'lead-in' && game.phase === 'turn';
  const placingAfterPause = game.stealMode && (
    game.phase === 'hold' && input.phase === 'turn' ||
    game.phase === 'steal' && ['turn', 'hold'].includes(input.phase)
  ) && ['place', 'preview', 'tip', 'pass-tip', 'quiet'].includes(action);
  const controlsAfterTimeout = game.stealMode && game.phase === 'hold' && input.phase === 'turn' &&
    ['reveal', 'skip-player'].includes(action);
  check(game.round === input.round && (game.phase === input.phase || crossedDeadline || crossedLeadIn || closedWindow || placingAfterPause || controlsAfterTimeout), 'This turn has changed.');
  const song = game.songs[game.round - 1];
  if (game.musicPause && ['place', 'preview', 'tip', 'quiet'].includes(action)) throw new GameError('The music phone paused the clock.');
  if (action === 'place' || action === 'preview') {
    check(me === game.turn && (game.phase === 'turn' ||
      (game.stealMode && ['hold', 'steal'].includes(game.phase))), 'Wait for your turn.');
    check(game.stealMode || now < game.until, 'Placement is closed.');
    check(Number.isInteger(slot) && slot >= 0 && slot <= game.players[me].timeline.length, 'Choose a gap.');
    if (action === 'place') {
      game.guesses[me] = slot;
      game.cursor = slot;
      game.placed = correct(game, slot);
    } else game.cursor = slot;
  } else if (action === 'pass-tip') {
    check(game.stealMode === 'sequential' && me === game.turn && !game.passed &&
      (!game.tipped || usesStealApproval(game) && !game.activeFirst) &&
      ['turn', 'hold', 'steal'].includes(game.phase), 'You cannot pass now.');
    game.passed = true;
    if (game.phase === 'steal' && game.computers) game.tasks = planOpponents(game, now);
  } else if (action === 'claim-steal' || action === 'release-steal') {
    check(game.stealMode === 'sequential' && acceptingSteals(game) &&
      canSteal(game, me) && !Object.hasOwn(game.guesses, me), 'Wait for a steal.');
    if (action === 'claim-steal') {
      check(game.stealClaim === null || game.stealClaim === me, 'Someone is already taking a steal.');
      game.stealClaim = me;
    } else if (game.stealClaim === me) game.stealClaim = null;
  } else if (action === 'tip' || action === 'quiet') {
    check((game.phase === 'turn' || game.phase === 'steal' || game.phase === 'hold') && me >= 0 && inRound(game, me),
      'This turn has ended.');
    const title = matches('title', input.answers?.title, song, game.spelling);
    const artist = matches('artist', input.answers?.artist, song, game.spelling);
    const year = matches('year', input.answers?.year, song, game.spelling);
    const hit = { either: title || artist, both: title && artist, title, artist,
      standard: year || title && artist }[game.tipRule];
    if (action === 'tip') {
      check(me === game.turn && (game.stealMode || Object.hasOwn(game.guesses, me)), 'Place the song first.');
      check(!game.passed, 'You passed on this guess.');
      check(!game.tipped, 'Tips already submitted.');
      if (game.stealMode) check(fields.some(field =>
        typeof input.answers?.[field] === 'string' && input.answers[field].trim()), 'Enter an answer or pass.');
      game.tipped = true;
      game.bonus = hit;
      if (game.stealMode) {
        game.activeHits = fields.filter(field => ({ title, artist, year })[field]);
        const matchesRule = game.tipRule === 'standard' ? hit : winsSteal(game, game.activeHits);
        if (matchesRule && game.stealWinner == null) {
          game.activeFirst = true;
          if (game.stealMode === 'sequential') game.stealsClosed = true;
        }
        if (game.stealMode === 'sequential' && acceptingSteals(game) && game.computers) {
          game.tasks = planOpponents(game, now);
        }
      }
      if (game.phase === 'steal' && !game.stealMode && !manualSteals(game) && (hit || !pending(game))) finish(game, hit ? null : game.partial);
    } else {
      check(me !== game.turn, 'Use your turn’s tip.');
      check(game.players[me].credits === 0 && !Object.hasOwn(game.guesses, me), 'Quiet tips are for players without steals.');
      check(!game.quiet[me], 'Already submitted.');
      game.quiet[me] = true;
      if (title || artist) game.players[me].dots++;
    }
  } else if (action === 'steal') {
    check(game.phase === 'steal' && me >= 0 && me !== game.turn, 'Wait for a steal.');
    check(!Object.hasOwn(game.guesses, me), 'Already submitted.');
    check(canSteal(game, me), 'You have no steals.');
    if (game.stealMode) {
      check(acceptingSteals(game), 'The steal window is closed.');
      if (game.stealMode === 'sequential') check(game.stealClaim === me ||
        (game.players[me].computer && game.stealClaim === null), 'Claim the next steal first.');
    }
    const answers = input.answers;
    check(answers && game.required.some(field => typeof answers[field] === 'string' && answers[field].trim()),
      'Enter at least one answer.');
    const considered = usesStealApproval(game) && game.stealMode === 'sequential'
      ? fields : [...new Set([...game.required, 'year'])];
    const submitted = {};
    for (const field of considered) {
      const value = answers[field] ?? '';
      check(typeof value === 'string' && value.length <= 200, 'Check the length of your answer.');
      if (value.trim()) submitted[field] = value.trim();
    }
    if (game.stealRule === 'standard' && !usesStealApproval(game)) {
      check(submitted.year || submitted.artist && submitted.title, 'Enter artist and title, or the exact year.');
    }
    const hits = considered.filter(field => matches(field, submitted[field], song, game.spelling));
    game.attempts.push({ index: me, answers: submitted, hits, canAward: !!(submitted.title || submitted.artist) });
    game.guesses[me] = hits;
    if (game.spending === 'submit') game.players[me].credits--;
    if (game.stealMode) {
      game.stealClaim = null;
      if (!game.activeFirst && game.stealWinner == null && winsSteal(game, hits)) {
        game.stealWinner = me;
        if (game.stealMode === 'sequential' && !usesStealApproval(game)) game.stealsClosed = true;
      }
      if (usesStealApproval(game) && game.stealMode === 'sequential' && hits.length === fields.length) {
        game.stealsClosed = true;
      }
    } else if (manualSteals(game)) {
      if (game.stealWinner == null && winsSteal(game, hits)) game.stealWinner = me;
    } else if (winsSteal(game, hits)) finish(game, me);
    else {
      // A year alone is only sufficient when the host explicitly selects year only.
      if (hits.some(f => f !== 'year') && game.partial === null) game.partial = me;
      if (!pending(game)) finish(game, game.partial);
    }
  } else {
    const controlsMusic = !game.provider && game.musicKey && input.key === game.musicKey;
    check(controller || (controlsMusic && ['play', 'scan-play'].includes(action)), 'Only the host can do this.');
    if (action === 'music' && ['lobby', 'cue'].includes(game.phase) && !game.practice && !game.provider) {
      const player = game.players[input.index];
      check(Number.isInteger(input.index) && player && !player.computer && player.name === name, 'Choose a seated player.');
      game.musicKey = game.musicKey === player.key ? null : player.key;
    } else if (action === 'remove-music' && game.phase === 'lobby') {
      game.musicPhone = null;
    } else if (action === 'start' && game.phase === 'lobby') {
      start(game);
    } else if (action === 'play' && game.phase === 'cue') {
      startTurn(game, now);
    } else if (action === 'scan-play' && game.phase === 'cue' && !game.provider) {
      check(input.payload === song.payload, 'Scan the QR for the current song.');
      game.scanRound = true;
      const delay = game.scanDelay ?? 3;
      if (delay === 0) startTurn(game, now);
      else {
        game.phase = 'lead-in';
        game.until = now + delay * 1000;
      }
    } else if (action === 'resume-timer' && game.musicPause) {
      resumeMusicClock(game, now);
      game.musicClock = false;
    } else if (action === 'restart-timer' && canRestartTimer(game)) {
      game.musicPause = null;
      game.musicClock = false;
      game.scanRound = false;
      startTurn(game, now);
    } else if (action === 'continue-round' && game.stealMode && game.phase === 'hold') {
      game.phase = 'steal';
      game.balances = game.players.map(p => p.credits);
      if (game.computers && acceptingSteals(game)) game.tasks = planOpponents(game, now);
    } else if (game.stealMode && ['turn', 'hold', 'steal'].includes(game.phase) &&
        ['reveal', 'skip-player'].includes(action)) {
      if (action === 'reveal') finish(game, game.stealWinner);
      else if (game.round === game.songs.length) {
        game.placed = game.bonus = false;
        finish(game, null, false);
      } else {
        game.turn = (game.turn + 1) % game.players.length;
        cue(game);
      }
    } else if ((action === 'next-player' || action === 'end-steals') && game.phase === 'steal' && !game.stealMode) {
      finish(game, manualSteals(game) ? game.stealWinner ?? null : game.partial);
    } else if (game.phase === 'reveal' && ['approve-steal', 'decline-steal'].includes(action)) {
      const { result } = game;
      const decision = result.decision;
      check(decision?.status === 'pending' && input.reviewId === result.id, 'This steal decision has changed.');
      const approve = action === 'approve-steal';
      let placement = null;
      if (approve && decision.partial && input.slot !== undefined) {
        check(!game.placed, 'The active player already placed this card correctly.');
        const timeline = result.scores[decision.index].timeline;
        const year = song.year;
        check(Number.isInteger(slot) && slot >= 0 && slot <= timeline.length &&
          (slot === 0 || timeline[slot - 1].year <= year) &&
          (slot === timeline.length || year <= timeline[slot].year), 'Choose a gap that fits the release year.');
        placement = slot;
      }
      decision.status = approve ? 'approved' : 'declined';
      settle(game, approve ? decision.index : null, placement);
    } else if (game.phase === 'reveal' && ['award', 'undo', 'confirm', 'next'].includes(action)) {
      const result = game.result;
      if (result.reviewable) check(input.reviewId === result.id, 'This result has changed. Review it again.');
      if (action === 'award') {
        check(result.reviewable && input.index !== game.challenger && input.index !== result.original &&
          game.attempts.some(a => a.index === input.index && a.canAward), 'Choose a submitted title or artist.');
        settle(game, input.index);
      } else if (action === 'undo') {
        check(game.challenger !== result.original, 'No override to undo.');
        settle(game, result.original);
      } else if (action === 'confirm') {
        check(result.confirm, 'No final result to confirm.');
        game.phase = 'finished';
      } else {
        check(!result.confirm && result.decision?.status !== 'pending', 'Finish reviewing the result first.');
        game.turn = (game.turn + 1) % game.players.length;
        cue(game);
      }
    } else if (action === 'skip' && game.phase === 'cue' && game.round < game.songs.length) {
      cue(game);
    } else if (action === 'remove' && game.phase === 'lobby' && Number.isInteger(input.index)
      && game.players[input.index] && game.players[input.index].name === name) {
      game.players.splice(input.index, 1);
    } else if (action === 'again' && game.phase === 'finished') {
      if (game.starterDeck) dealStartingCards(game);
      else game.songs = shuffled(game.songs, game.songs[0]);
      game.players.forEach(p => {
        if (!game.starterDeck) p.timeline = [game.seed];
        p.credits = startingSteals(game);
        p.dots = 0;
        delete p.joinedRound;
      });
      game.turn = (game.turn + 1) % game.players.length;
      game.round = 0;
      cue(game);
    } else throw new GameError('This action is no longer available.');
  }
  return input.key;
}

export function view(game, key) {
  const host = game.host === key;
  const controller = canControlRoom(game, key);
  const dedicatedMusic = Boolean(game.musicPhone && game.musicPhone.key === key);
  const playing = ['turn', 'hold', 'steal'].includes(game.phase);
  const me = host && game.practice && playing ? 0 : game.players.findIndex(p => p.key === key);
  check(host || dedicatedMusic || me >= 0, 'This session has ended.');
  const { phase, round, turn, until, seconds, target, winner } = game;
  const song = game.songs[round - 1];
  const reveal = phase === 'reveal' || phase === 'finished';
  return {
    practice: game.practice, computers: game.computers, provider: game.provider, musicPhone: game.musicPhone?.name, dedicatedMusic, controller, music: game.players.findIndex(p => p.key === game.musicKey),
    phase, round, turn, until: ['lead-in', 'turn'].includes(phase) ? until : 0, seconds, scanDelay: game.scanDelay ?? 3, target, winner, me, required: game.required, total: game.songs.length,
    stealRule: game.stealRule, manualSteals: manualSteals(game),
    ...(game.stealMode ? {
      stealMode: game.stealMode, skipStealApproval: game.skipStealApproval,
      activeCanPass: game.stealMode === 'sequential' && !game.passed &&
        (!game.tipped || usesStealApproval(game) && !game.activeFirst),
      passed: game.passed, trackEnded: game.trackEnded,
      stealsOpen: acceptingSteals(game), stealsClosed: game.stealsClosed, stealClaim: game.stealClaim,
    } : {}),
    waitingForTurn: me >= 0 && !inRound(game, me),
    spelling: game.spelling, spending: game.spending, missed: game.missed, cardRule: game.cardRule, tipRule: game.tipRule,
    players: game.players.map(({ name, timeline, credits, computer }, i) => ({
      name, timeline, computer, credits: phase === 'steal' && i !== me ? game.balances[i] : credits,
    })),
    ...(phase === 'finished' ? { dots: game.players.map(p => p.dots) } : {}),
    submitted: me === turn ? !!game.tipped : phase === 'turn' ? !!game.quiet?.[me] : Object.hasOwn(game.guesses, me),
    quietSubmitted: Boolean(game.quiet?.[me]),
    quietEligible: me >= 0 && inRound(game, me) && me !== turn && game.players[me].credits === 0 && !Object.hasOwn(game.guesses, me),
    ...(game.musicPause ? { pausedMs: game.musicPause.remaining } : {}),
    ...(dedicatedMusic && phase === 'reveal' && game.result.decision?.status !== 'pending' && (!game.result.reviewable || manualSteals(game)) && !game.result.confirm ? { canMusicNext: true } : {}),
    ...(controller && canRestartTimer(game) ? { canRestartTimer: true } : {}),
    ...(controller && !game.practice && ['turn', 'hold', 'steal'].includes(phase) ? { cursor: game.cursor } : {}),
    choice: me === turn || controller && !game.practice ? game.guesses[turn] ?? null : null,
    ...(game.provider === 'youtube'
      ? { ...((host && phase === 'cue' || dedicatedMusic && phase !== 'lobby') ? { scanCode: game.scanCode } : {}),
          ...(dedicatedMusic && ['cue', 'lead-in', 'turn', 'hold', 'steal'].includes(phase) && !game.trackEnded ? { payload: song.payload } : {}) }
      : (controller || key === game.musicKey) && phase === 'cue' ? { payload: song.payload } : {}),
    ...(reveal && game.result.decision ? {
      stealDecision: {
        ...game.result.decision,
        hits: game.result.decision.status === 'defended' ? game.activeHits : game.guesses[game.result.decision.index],
        manualPlacement: game.result.decision.partial && !game.placed,
        cardRecipient: game.result.decision.status === 'pending'
          ? cardRecipient(game, game.result.decision.partial ? null : game.result.decision.index)
          : winner,
      },
      ...(controller && game.result.decision.status === 'pending' ? {
        reviewId: game.result.id,
        stealSubmission: game.attempts.find(attempt => attempt.index === game.result.decision.index)?.answers,
      } : {}),
    } : {}),
    ...(reveal ? { overridden: game.challenger !== game.result.original } : {}),
    ...(controller && phase === 'reveal' && game.result.reviewable ? {
      reviewId: game.result.id, confirmFinal: game.result.confirm, original: game.result.original,
      attempts: game.attempts.map(a => ({ ...a, recipient: cardRecipient(game, a.index) })),
    } : {}),
    ...(reveal ? { song: answer(song), bonus: game.bonus, challenger: game.challenger,
      stealFull: game.challenger !== null && winsSteal(game, game.guesses[game.challenger]),
      hits: game.challenger === null ? [] : game.guesses[game.challenger] } : {}),
  };
}
