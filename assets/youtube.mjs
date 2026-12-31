import { roundActions } from './round-actions.mjs';
// Derived from the working countdown-test.html prototype.
import { loadBaseDecks, mixId, onlyPersonalDecks, setupGameDeckPicker } from './deck-picker.mjs';
import { bingoCreditLabel } from './bingo.mjs';
import { getLibrary, shuffled } from './cards.mjs';
import { playableMix } from './deck-mix.mjs';
import { icon } from './navigation.mjs';
import { isYouTubeId, youtubeVideoId } from './scan-target.mjs';

const pageUrl = new URL(location.href);
const earlyPlayer = pageUrl.searchParams.get('prepare') !== '0';
const requestedId = pageUrl.searchParams.get('video');
const scannedId = isYouTubeId(requestedId) ? requestedId : null;
const deckPicker = document.getElementById('active-deck');
const mixPicker = document.getElementById('mix-decks');
// Build the live mix from the same catalogue as the chooser. A scan or TV cue
// already identifies its track and must not wait for catalogue loading.
const needsCatalogue = !scannedId && !pageUrl.searchParams.has('room-playback');
const catalog = needsCatalogue ? await loadBaseDecks().catch(() => []) : [];
const picker = setupGameDeckPicker(deckPicker, mixPicker, changeDecks, catalog);
const chooseDeckGrid = document.getElementById('choose-deck-grid');
chooseDeckGrid.onclick = async () => {
  chooseDeckGrid.disabled = true;
  try {
    const { setupDeckGrid } = await import('./deck-grid.mjs');
    setupDeckGrid(chooseDeckGrid, picker, () => ({ basic: catalog, personal: onlyPersonalDecks(getLibrary()) }));
  } catch {
    message('Deck chooser unavailable', 'Choose a saved deck from the list.');
    chooseDeckGrid.disabled = false;
    return;
  }
  chooseDeckGrid.disabled = Boolean(round);
  if (!round) chooseDeckGrid.click();
};
if (scannedId) chooseDeckGrid.hidden = deckPicker.hidden = mixPicker.closest('details').hidden = true;
const answer = document.getElementById('song-answer');
const answerButton = document.getElementById('answer-button');
const nextSong = document.getElementById('next-song');
const shuffleDeck = document.getElementById('shuffle-live');
const diagnostics = pageUrl.searchParams.get('diagnostics') === '1';
const debugPanel = document.getElementById('debug-panel');
if (diagnostics) debugPanel.hidden = false;
else debugPanel.remove();
const diagnosticOutput = document.getElementById('diagnostics');
const events = [];
document.getElementById('copy-diagnostics')?.addEventListener('click', async () => {
  const status = document.getElementById('copy-status');
  const timing = document.getElementById('timing').textContent;
  try {
    await navigator.clipboard.writeText([timing, ...events].filter(Boolean).join('\n'));
    status.textContent = 'Copied.';
  } catch {
    status.textContent = 'Clipboard unavailable. Select the diagnostic text to copy it.';
  }
});

function logEvent(name) {
  if (!diagnostics) return;
  events.push(`${Math.round(performance.now())} ms  ${name}`);
  if (events.length > 100) events.shift();
  diagnosticOutput.textContent = events.join('\n');
}

document.getElementById('clear-diagnostics')?.addEventListener('click', () => {
  events.length = 0;
  diagnosticOutput.textContent = '';
  document.getElementById('timing').textContent = '';
});

let songs, hasExtraScan, orderKey, bookmarkKey;
let currentSong = 0;
let playedCurrent = false;
function readSongPool() {
  const decks = picker.read();
  const id = mixId(decks);
  const pool = playableMix(decks, 'youtube');
  const scan = scannedId && pool.find(song => song.youtubeId === scannedId);
  hasExtraScan = Boolean(scannedId && !scan);
  orderKey = 'myster.live.order.' + id;
  bookmarkKey = (roomMode ? 'myster.tv.bookmark' : earlyPlayer ? 'myster.early.bookmark' : 'myster.youtube.bookmark') +
    (scannedId ? '.' + scannedId : id === 'default' ? '' : '.deck.' + id);
  if (scannedId) {
    return [scan || { youtubeId: scannedId }, ...shuffled(pool.filter(song => song !== scan))];
  }
  return pool;
}

function prepareQueue(resume = false) {
  const pool = readSongPool();
  currentSong = 0;
  playedCurrent = false;
  if (roomMode || scannedId) {
    songs = pool;
    return;
  }
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(orderKey)); } catch { /* Storage is optional. */ }
  const byId = new Map(pool.map(song => [song.youtubeId, song]));
  if (resume && Array.isArray(saved?.ids) && saved.ids.length === pool.length &&
      new Set(saved.ids).size === pool.length && saved.ids.every(id => byId.has(id)) &&
      Number.isInteger(saved.index) && saved.index >= 0 && saved.index < pool.length) {
    songs = saved.ids.map(id => byId.get(id));
    currentSong = saved.index;
    playedCurrent = saved.played === true;
  } else {
    songs = shuffled(pool, byId.get(saved?.ids?.[0]));
  }
  saveQueue();
}

function saveQueue() {
  if (roomMode || scannedId) return;
  try {
    sessionStorage.setItem(orderKey, JSON.stringify({
      ids: songs.map(song => song.youtubeId), index: currentSong, played: playedCurrent,
    }));
  } catch { /* A fresh visit can always start a new queue. */ }
}

function changeDecks() {
  if (roomMode || round) return;
  prepareQueue();
  renderQueue();
}

function updateSongCount() {
  const offset = hasExtraScan ? 1 : 0;
  const position = currentSong + 1 - offset;
  document.getElementById('song-count').textContent = position === 0
    ? 'Scanned video' : `Song ${position} of ${songs.length - offset}`;
}
answerButton.addEventListener('click', () => {
  const song = songs[currentSong];
  document.getElementById('song-year').textContent = song.year;
  document.getElementById('song-title').textContent = song.title;
  document.getElementById('song-artist').textContent = song.artist;
  document.getElementById('song-bingo-credit').textContent = bingoCreditLabel(song);
  answer.hidden = !answer.hidden;
  cover.hidden = !answer.hidden;
  answerButton.querySelector('span').textContent = answer.hidden ? 'Reveal song' : 'Hide song';
});

function hideAnswer() {
  answer.hidden = true;
  cover.hidden = false;
  answerButton.querySelector('span').textContent = 'Reveal song';
}

nextSong.addEventListener('click', () => {
  if (roomMode || round || currentSong + 1 >= songs.length) return;
  currentSong++;
  playedCurrent = false;
  saveQueue();
  renderQueue();
});
shuffleDeck.addEventListener('click', () => {
  if (roomMode || scannedId || round) return;
  prepareQueue();
  renderQueue();
});

function renderQueue() {
  hideAnswer();
  answerButton.disabled = !playedCurrent;
  action.hidden = !songs.length;
  action.disabled = !songs.length || playedCurrent;
  nextSong.parentElement.hidden = !songs.length;
  document.getElementById('edit-links').hidden = Boolean(songs.length);
  shuffleDeck.hidden = Boolean(scannedId) || songs.length < 2;
  nextSong.disabled = currentSong + 1 >= songs.length;
  if (songs.length) {
    updateSongCount();
    if (playedCurrent) showPlayedSong();
    else message('Ready to play?', 'Start the round, then turn your phone face down.');
  } else {
    document.getElementById('song-count').textContent = '';
    message('No YouTube songs', 'Choose another deck or add YouTube links in the deck library.');
  }
}

const cover = document.querySelector('#cover');
const screenArea = document.querySelector('#screen');
const title = document.querySelector('#title');
const detail = document.querySelector('#detail');
const action = document.querySelector('#action');
let round = null;
let roomPlayback;
const roomMode = pageUrl.searchParams.get('room-playback') === '1';
let roomSong;
let roomCue;
let roomPosition = 0;
let roomHeld = false;
let roomRace = false;
let motionAuthorized = typeof window.DeviceOrientationEvent?.requestPermission !== 'function';

function setAction(label, symbol) {
  action.dataset.icon = symbol;
  action.querySelector('svg')?.replaceWith(icon(symbol));
  action.querySelector('span').textContent = label;
}

function message(heading, description) {
  title.textContent = heading;
  detail.textContent = description;
}

function showPlayedSong() {
  message('Round complete', currentSong + 1 < songs.length ? 'Choose Next song to continue.'
    : songs.length > 1 ? 'Shuffle and restart to play a new order.' : 'Choose another deck to keep playing.');
}

function finish(heading, description) {
  const previous = round;
  round = null;
  chooseDeckGrid.disabled = mixPicker.disabled = deckPicker.disabled = false;
  logEvent('Round ended');
  nextSong.disabled = currentSong + 1 >= songs.length;
  shuffleDeck.disabled = false;
  answerButton.disabled = !songs[currentSong]?.title || (!previous.position && !previous.hasPlayed);
  removeVideo(previous);
  try { sessionStorage.removeItem(bookmarkKey); } catch { /* Storage is optional. */ }
  message(heading, description);
  if (!roomMode && !scannedId && (previous.position || previous.hasPlayed)) {
    playedCurrent = true;
    action.disabled = true;
    showPlayedSong();
    saveQueue();
  }
  setAction('Start round', 'play');
}

function removeVideo(test) {
  const player = test.player;
  test.preparing = false;
  test.readyAt = null;
  test.usedPrepared = false;
  test.frame = null;
  test.player = null;
  clearTimeout(test.timeout);
  try {
    player?.destroy();
  } finally {
    screenArea.replaceChildren();
    cover.hidden = false;
  }
}

function pauseOnPickup(test, prepareResume = true) {
  logEvent('Player stopped');
  if (test.started) roomPlayback?.paused();
  const seconds = test.player?.getCurrentTime?.();
  if (test.started && Number.isFinite(seconds)) test.position = Math.max(0, Math.floor(seconds));
  if (roomMode) roomPosition = test.position;
  removeVideo(test);
  test.started = false;
  test.manual = false;
  try { sessionStorage.setItem(bookmarkKey, JSON.stringify({ id: test.id, position: test.position, ...(roomMode ? { cue: roomCue } : {}) })); } catch { /* Keep the in-memory position. */ }
  setAction('End round', 'stop');
  message('Paused', 'Turn your phone face down to continue.');
  if (prepareResume) preparePlayer(test);
}

function inView(frame) {
  const box = frame.getBoundingClientRect();
  const visibleHeight = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
  const visibleWidth = Math.min(innerWidth, box.right) - Math.max(0, box.left);
  return !document.hidden && visibleWidth > 0 && visibleHeight > 0 &&
    visibleHeight * visibleWidth > box.width * box.height / 2;
}

function manualPlay(test) {
  if (round !== test || test.started) return;
  clearTimeout(test.timeout);
  test.manual = true;
  message('Tap Play in the video', 'Automatic playback didn’t start. Use YouTube’s Play button to continue.');
}

function connect(test) {
  if (round !== test || test.player || test.manual || !test.frame || !window.YT?.Player) return;
  const frame = test.frame;
  test.initAt = performance.now();
  logEvent('Player initialization');
  test.player = new YT.Player(frame, {
    events: {
      onReady({target}) {
        if (round !== test || test.frame !== frame || test.started || test.manual) return;
        if (test.preparing) {
          test.readyAt = performance.now();
          logEvent('Empty player ready');
          return;
        }
        if (!test.faceDown || !test.armed || document.hidden) return;
        if (!inView(test.frame)) return manualPlay(test);
        logEvent('Player ready and visible');
        test.playAt = performance.now();
        target.playVideo();
      },
      onAutoplayBlocked() {
        if (test.frame === frame && !test.preparing) {
          logEvent('Autoplay blocked');
          manualPlay(test);
        }
      },
      onStateChange({data}) {
        if (round !== test || test.frame !== frame || test.preparing) return;
        if (data === YT.PlayerState.PLAYING) {
          clearTimeout(test.timeout);
          test.started = true;
          test.hasPlayed = true;
          logEvent('YouTube playing event');
          roomPlayback?.playing();
          if (diagnostics && test.playAt && !test.reported) {
            test.reported = true;
            const end = performance.now();
            const ms = duration => Math.round(duration) + ' ms';
            const setup = test.usedPrepared ? [
              'Early player ready before gate ' + ms(test.gateAt - test.readyAt),
              'Gate to play request ' + ms(test.playAt - test.gateAt),
            ] : [
              'Gate to iframe ' + ms(test.frameAt - test.gateAt),
              'Iframe to API initialization ' + ms(test.initAt - test.frameAt),
              'Initialization to play request ' + ms(test.playAt - test.initAt),
            ];
            document.getElementById('timing').textContent = [
              test.resuming ? 'Resume' : 'First play',
              ...setup,
              'Request to PLAYING ' + ms(end - test.playAt),
              'Total after gate ' + ms(end - test.gateAt),
            ].join('\n');
          }
          message('Playing', test.resuming ? 'Playback resumed. Pick up your phone to pause.' : 'Pick up your phone to pause.');
        } else if (data === YT.PlayerState.BUFFERING) {
          logEvent('YouTube buffering');
          message('Buffering…', 'Keep the phone face down while YouTube loads the song.');
        } else if (data === YT.PlayerState.PAUSED && test.started) {
          roomPlayback?.paused();
          message('Paused', 'Tap Play in the video to resume.');
        } else if (data === YT.PlayerState.ENDED) {
          roomPlayback?.send('music-ended');
          finish('Song finished', 'Start another round or choose the next song.');
        }
      },
      onError({data}) {
        if (round !== test || test.frame !== frame) return;
        if (test.preparing) {
          logEvent('Preparation failed, using standard startup');
          removeVideo(test);
          return;
        }
        if (test.started) roomPlayback?.paused();
        logEvent('YouTube error ' + data);
        const description = data === 100 ? 'This video was removed or made private. Try another song.' :
          [101, 150].includes(data) ? 'This video cannot play in an embedded player. Choose another video in Deck library.' :
          'YouTube could not play this song. Try again or choose another song.';
        finish('Song unavailable', description);
      }
    }
  });
}

function createFrame(test, preparing) {
  test.preparing = preparing;
  const frame = document.createElement('iframe');
  test.frameAt = performance.now();
  test.playAt = null;
  test.reported = false;
  logEvent('Iframe created');
  const url = new URL('https://www.youtube.com/embed/' + (preparing ? '' : test.id));
  url.searchParams.set('origin', location.origin);
  url.searchParams.set('enablejsapi', '1');
  url.searchParams.set('playsinline', '1');
  if (!preparing && test.position > 0) url.searchParams.set('start', String(test.position));
  frame.title = 'YouTube music video';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = url.href;
  test.frame = frame;
  screenArea.append(frame);
}

function preparePlayer(test) {
  if (!earlyPlayer || document.hidden) return;
  cover.hidden = true;
  logEvent('Preparing empty player');
  createFrame(test, true);
  connect(test);
}

function openVideo(test) {
  if (test.preparing && !test.readyAt) {
    logEvent('Preparation incomplete, using standard startup');
    removeVideo(test);
  }
  cover.hidden = true;
  setAction('Stop', 'stop');
  message('Opening YouTube…', 'The music may take a moment to load.');
  if (!test.frame) createFrame(test, false);
  const frame = test.frame;
  frame.scrollIntoView({block: 'nearest'});
  test.timeout = setTimeout(() => manualPlay(test), 12000);
  if (!test.preparing) return connect(test);

  // Keep the prepared player empty until the face-down gate opens.
  if (!inView(frame) || typeof test.player?.loadVideoById !== 'function') {
    logEvent('Prepared player unavailable, using standard startup');
    removeVideo(test);
    return openVideo(test);
  }
  test.preparing = false;
  test.usedPrepared = true;
  test.playAt = performance.now();
  logEvent('Loading song in prepared player');
  test.player.loadVideoById(test.id, test.position);
}

function openIfReady(test) {
  if (round !== test || roomHeld || !test.armed || !test.faceDown || (test.frame && !test.preparing) || document.hidden) return;
  test.resuming = !!test.hasPlayed || test.position > 0;
  test.gateAt = performance.now();
  logEvent('Face-down playback gate opened');
  openVideo(test);
}

function handleOrientation({beta, gamma}) {
  const test = round;
  if (!test || document.hidden) return;
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return;
  const radians = Math.PI / 180;
  const normal = Math.cos(beta * radians) * Math.cos(gamma * radians);
  const wasFaceDown = test.faceDown;
  const activeFrame = test.frame && !test.preparing;
  test.faceDown = normal < (activeFrame ? -0.65 : -0.85);
  if (test.faceDown !== wasFaceDown) logEvent(test.faceDown ? 'Face down detected' : 'Face up detected');
  if (activeFrame && !test.faceDown) {
    pauseOnPickup(test);
  } else {
    openIfReady(test);
  }
}

async function start(position = 0) {
  const song = roomMode ? roomSong : songs[currentSong];
  if (!song) return;
  warmApi();
  hideAnswer();
  answerButton.disabled = true;
  nextSong.disabled = true;
  shuffleDeck.disabled = true;
  logEvent('Round requested');
  const test = {id: song.youtubeId, armed: false, faceDown: false, position};
  round = test;
  chooseDeckGrid.disabled = mixPicker.disabled = deckPicker.disabled = true;
  setAction('Cancel', 'close');
  try {
    if ((!roomMode || !motionAuthorized) && typeof window.DeviceOrientationEvent?.requestPermission === 'function' &&
        await window.DeviceOrientationEvent.requestPermission() !== 'granted') {
      if (round === test) finish('Motion permission needed', 'Allow motion access to start playback face down.');
      return;
    }
  } catch {
    if (round === test) finish('Motion unavailable', 'Check motion permissions in your browser.');
    return;
  }
  if (round !== test) return;
  if (roomMode) motionAuthorized = true;
  test.armed = true;
  logEvent('Round armed');
  message('Waiting for the flip', 'Turn your phone face down to start playback.');
  if (diagnostics) document.getElementById('timing').textContent = '';
  preparePlayer(test);
  openIfReady(test);
}

function suspendPlayback() {
  if (!round) return;
  round.faceDown = false;
  if (round.preparing) removeVideo(round);
  else if (round.frame) pauseOnPickup(round, false);
}

action.addEventListener('click', () => {
  if (!round) {
    if (!playedCurrent) start(roomMode ? roomPosition : 0);
    return;
  }
  if (roomRace) {
    roomPlayback?.send('music-ended');
    finish('Song stopped', 'Steals are closed. Reveal when the group is ready.');
  } else if (roomMode && round.started) {
    round.faceDown = false;
    pauseOnPickup(round);
  } else finish(round.hasPlayed ? 'Stopped' : 'Cancelled', 'Tap below to try again.');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendPlayback();
});
window.addEventListener('deviceorientation', handleOrientation);
window.addEventListener('pagehide', suspendPlayback);
prepareQueue(performance.getEntriesByType('navigation')[0]?.type === 'reload');
if (!roomMode) renderQueue();
try {
  const saved = roomMode ? null : JSON.parse(sessionStorage.getItem(bookmarkKey));
  const index = songs.findIndex(song => song.youtubeId === saved?.id);
  if (index >= 0 && Number.isSafeInteger(saved.position) && saved.position >= 0) {
    currentSong = index;
    chooseDeckGrid.disabled = mixPicker.disabled = deckPicker.disabled = true;
    nextSong.disabled = true;
    shuffleDeck.disabled = true;
    round = {id: saved.id, armed: true, faceDown: false, position: saved.position};
    setAction('End round', 'stop');
    message('Paused', 'Turn your phone face down to continue.');
  }
} catch { /* Start normally if storage is unavailable. */ }
if (roomMode) {
  message('Connecting to the room', 'Keep this page open on the music phone.');
} else if (songs.length) {
  updateSongCount();
}

window.onYouTubeIframeAPIReady = () => {
  logEvent('Iframe API available');
  if (round) connect(round);
};
// Fetch the API on play intent. Scans and restored rounds warm it immediately.
let api;
function warmApi() {
  if (api || window.YT?.Player) return;
  api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  api.onerror = () => { api.remove(); api = null; };
  document.head.append(api);
}
for (const event of ['focus', 'pointerenter', 'pointerdown']) action.addEventListener(event, warmApi);
if (round || new URL(document.referrer || location.href).origin === location.origin && document.referrer) warmApi();

if (!earlyPlayer) document.querySelector('a[href="scan.html"]').href = 'scan.html?prepare=0';

const armFromScan = ['arm', 'countdown'].some(key => pageUrl.searchParams.get(key) === '1');
if (!roomMode && scannedId && armFromScan) {
  pageUrl.searchParams.delete('arm');
  // The scan starts one round. Reloads keep the selected video and bookmark.
  pageUrl.searchParams.delete('countdown');
  history.replaceState(history.state, '', pageUrl);
  if (!round) start();
}


if (roomMode) {
  action.disabled = true;
  nextSong.disabled = true;
  shuffleDeck.hidden = true;
  chooseDeckGrid.hidden = deckPicker.hidden = mixPicker.closest('details').hidden = true;
  document.querySelector('.deck-caption').hidden = true;
  document.querySelector('main h1').textContent = 'Music phone';
  answer.hidden = answerButton.hidden = true;
  const back = document.createElement('a');
  back.className = 'button';
  back.href = 'join.html';
  back.textContent = 'Back to room';
  action.parentElement.append(back);
  const toolbar = document.createElement('div');
  toolbar.className = 'music-round-toolbar';
  action.before(toolbar);
  const [{ connectRoomPlayback }, { render }] = await Promise.all([
    import('./room-playback.mjs'), import('./room-view.mjs'),
  ]);
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = 'assets/room.css';
  document.head.append(style);
  const controls = document.createElement('details');
  controls.className = 'music-room-controls';
  const summary = document.createElement('summary');
  summary.textContent = 'Room controls';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const hostView = document.createElement('section');
  hostView.id = 'game';
  controls.append(summary, status, hostView);
  document.querySelector('main').append(controls);
  const interaction = { onMusicPlayer: true };
  let currentRoom;
  let signature;
  let roomOffset = 0;
  const control = (name, details) => {
    status.textContent = '';
    if (name === 'close' && !confirm('Close this room for everyone?')) return;
    roomPlayback.send(name, details);
  };
  function showControls(state) {
    currentRoom = state;
    if (!state) {
      toolbar.replaceChildren();
      controls.hidden = true;
      return;
    }
    controls.hidden = false;
    roomOffset = state.now - Date.now();
    const { now, ...room } = state;
    const snapshot = JSON.stringify(room);
    if (signature === snapshot) return;
    signature = snapshot;
    toolbar.replaceChildren(...(state.stealMode ? [roundActions(room, control)] : []));
    render(hostView, room, control, interaction);
    const closeRoom = document.createElement('button');
    closeRoom.type = 'button';
    closeRoom.textContent = 'Close room';
    closeRoom.onclick = () => control('close');
    hostView.append(closeRoom);
    updateClock();
  }
  function updateClock() {
    const clock = hostView.querySelector('#left');
    if (clock && currentRoom) {
      clock.textContent = Math.max(0, Math.ceil((currentRoom.pausedMs ??
        currentRoom.until - roomOffset - Date.now()) / 1000));
    }
  }
  setInterval(updateClock, 150);

  function updateRoom(state) {
    const wasHeld = roomHeld;
    roomHeld = state?.phase === 'hold';
    roomRace = state?.phase === 'steal' && state.stealMode === 'race';
    showControls(state);
    action.hidden = roomHeld;
    nextSong.hidden = Boolean(state?.stealMode);
    const id = state?.payload && youtubeVideoId(state.payload);
    const endSteals = state?.phase === 'steal' && state.manualSteals;
    nextSong.textContent = endSteals ? 'Next player' : 'Next song';
    nextSong.disabled = !endSteals && !state?.canMusicNext;
    if (!id) {
      if (round) finish('Playback ended', '');
      roomCue = roomSong = null;
      action.disabled = true;
      if (!state) message(state === null ? 'Music session ended' : 'Reconnecting…',
        state === null ? 'Return to the room and join as the music phone.' : 'Keep this page open.');
      else if (state.phase === 'lobby') message('Waiting for the game', 'The first track appears when the host starts.');
      else if (state.phase === 'finished') message('Game finished', 'Return to the room for the results.');
      else message('Song ended', state.canMusicNext ? 'Advance when everyone is ready.' :
        state.stealMode ? 'Reveal when the group is ready.' : 'Wait for the host to review the result.');
      nextSong.disabled = !state?.canMusicNext;
      return;
    }
    if (roomCue === state.scanCode) {
      if (roomHeld && !wasHeld && round?.frame) {
        if (round.preparing) removeVideo(round);
        else pauseOnPickup(round, false);
      }
      if (roomHeld) message('Round paused', 'Continue when the group is ready.');
      else if (wasHeld && round) openIfReady(round);
      return;
    }
    if (round) finish('Song changed', '');
    roomCue = state.scanCode;
    roomSong = { youtubeId: id };
    bookmarkKey = 'myster.tv.bookmark.' + state.code;
    let position = 0;
    try {
      const saved = JSON.parse(sessionStorage.getItem(bookmarkKey));
      if (saved?.cue === roomCue && saved.id === id && Number.isSafeInteger(saved.position)) position = saved.position;
    } catch { /* Start the song from the beginning. */ }
    roomPosition = position;
    action.disabled = false;
    if (motionAuthorized) void start(position);
    else {
      setAction('Enable motion', 'play');
      message('Enable motion to play', 'Tap Enable motion, then turn the phone face down.');
    }
  }
  roomPlayback = connectRoomPlayback(updateRoom, message => { status.textContent = message || 'This control is unavailable.'; });
  nextSong.addEventListener('click', () => {
    if (nextSong.disabled) return;
    if (currentRoom?.phase === 'steal') control('next-player');
    else control('music-next', { reviewId: currentRoom?.reviewId });
    nextSong.disabled = true;
  });
  if (roomPlayback) void roomPlayback.connect();
  else updateRoom(null);
}
