// Derived from the working countdown-test.html prototype.
import { getCards } from './cards.mjs';
import { isYouTubeId } from './scan-target.mjs';

const pageUrl = new URL(location.href);
const requestedId = pageUrl.searchParams.get('video');
const scannedId = isYouTubeId(requestedId) ? requestedId : null;
const songs = getCards().filter(card => card.youtubeId);
const selected = scannedId && songs.findIndex(card => card.youtubeId === scannedId);
if (selected === -1) songs.unshift({ youtubeId: scannedId });
const answer = document.getElementById('song-answer');
const answerButton = document.getElementById('answer-button');
const nextSong = document.getElementById('next-song');
const diagnosticOutput = document.getElementById('diagnostics');
const events = [];

function logEvent(name) {
  events.push(`${Math.round(performance.now())} ms  ${name}`);
  if (events.length > 100) events.shift();
  diagnosticOutput.textContent = events.join('\n');
}

document.getElementById('clear-diagnostics').addEventListener('click', () => {
  events.length = 0;
  diagnosticOutput.textContent = '';
  document.getElementById('timing').textContent = '';
});

let currentSong = selected > 0 ? selected : 0;
answerButton.addEventListener('click', () => {
  const song = songs[currentSong];
  document.getElementById('song-year').textContent = song.year;
  document.getElementById('song-title').textContent = song.title;
  document.getElementById('song-artist').textContent = song.artist;
  answer.hidden = !answer.hidden;
  cover.hidden = !answer.hidden;
  answerButton.textContent = answer.hidden ? 'Reveal song' : 'Hide song';
});

function hideAnswer() {
  answer.hidden = true;
  cover.hidden = false;
  answerButton.textContent = 'Reveal song';
}

nextSong.disabled = songs.length < 2;
nextSong.addEventListener('click', () => {
  if (round || !songs.length) return;
  currentSong = (currentSong + 1) % songs.length;
  hideAnswer();
  answerButton.disabled = true;
  message('Ready to play?', 'Start the countdown, then turn your phone face down.');
});

const cover = document.querySelector('#cover');
const count = document.querySelector('#count');
const screenArea = document.querySelector('#screen');
const title = document.querySelector('#title');
const detail = document.querySelector('#detail');
const action = document.querySelector('#action');
const bookmarkKey = 'myster.youtube.bookmark' + (scannedId ? '.' + scannedId : '');
let round = null;

function message(heading, description) {
  title.textContent = heading;
  detail.textContent = description;
}

function finish(heading, description) {
  const previous = round;
  round = null;
  logEvent('Round ended');
  nextSong.disabled = songs.length < 2;
  answerButton.disabled = !songs[currentSong]?.title || (!previous.position && !previous.hasPlayed);
  clearInterval(previous.countdown);
  removeVideo(previous);
  try { sessionStorage.removeItem(bookmarkKey); } catch { /* Storage is optional. */ }
  count.hidden = true;
  message(heading, description);
  action.textContent = 'Play in 3 seconds';
}

function removeVideo(test) {
  const player = test.player;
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

function pauseOnPickup(test) {
  logEvent('Player stopped');
  const seconds = test.player?.getCurrentTime?.();
  if (test.started && Number.isFinite(seconds)) test.position = Math.max(0, Math.floor(seconds));
  removeVideo(test);
  test.started = false;
  test.manual = false;
  test.failed = false;
  try { sessionStorage.setItem(bookmarkKey, JSON.stringify({ id: test.id, position: test.position })); } catch { /* Keep the in-memory position. */ }
  action.textContent = 'End round';
  message('Paused', 'Turn your phone face down to continue.');
}

function inView(frame) {
  const box = frame.getBoundingClientRect();
  const visibleHeight = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
  const visibleWidth = Math.min(innerWidth, box.right) - Math.max(0, box.left);
  return !document.hidden && visibleWidth > 0 && visibleHeight > 0 &&
    visibleHeight * visibleWidth > box.width * box.height / 2;
}

function manualPlay(test) {
  if (round !== test || test.started || test.failed) return;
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
        if (round !== test || test.frame !== frame || test.started || test.failed || test.manual) return;
        if (!test.faceDown) return;
        if (!inView(test.frame)) return manualPlay(test);
        logEvent('Player ready and visible');
        test.playAt = performance.now();
        target.playVideo();
      },
      onAutoplayBlocked() {
        if (test.frame === frame) {
          logEvent('Autoplay blocked');
          manualPlay(test);
        }
      },
      onStateChange({data}) {
        if (round !== test || test.frame !== frame || test.failed) return;
        if (data === YT.PlayerState.PLAYING) {
          clearTimeout(test.timeout);
          test.started = true;
          test.hasPlayed = true;
          logEvent('YouTube playing event');
          if (test.playAt && !test.reported) {
            test.reported = true;
            const end = performance.now();
            const ms = duration => Math.round(duration) + ' ms';
            document.getElementById('timing').textContent = [
              'Gate to iframe ' + ms(test.frameAt - test.gateAt),
              'Iframe to API initialization ' + ms(test.initAt - test.frameAt),
              'Initialization to play request ' + ms(test.playAt - test.initAt),
              'Request to PLAYING ' + ms(end - test.playAt),
              'Total after gate ' + ms(end - test.gateAt),
            ].join('\n');
          }
          message('Playing', 'Pick up your phone to pause.');
        } else if (data === YT.PlayerState.BUFFERING) {
          logEvent('YouTube buffering');
        } else if (data === YT.PlayerState.PAUSED && test.started) {
          message('Paused', 'Tap Play in the video to resume.');
        } else if (data === YT.PlayerState.ENDED) {
          finish('Song finished', 'You can run the countdown again.');
        }
      },
      onError({data}) {
        if (round !== test || test.frame !== frame) return;
        test.failed = true;
        logEvent('YouTube error ' + data);
        clearTimeout(test.timeout);
        message('YouTube error ' + data, 'Keep the error number and tap Stop to reset the test.');
      }
    }
  });
}

function openVideo(test) {
  cover.hidden = true;
  count.hidden = true;
  action.textContent = 'Stop';
  message('Opening YouTube…', 'The music may take a moment to load.');
  const frame = document.createElement('iframe');
  test.frameAt = performance.now();
  test.playAt = null;
  test.reported = false;
  logEvent('Iframe created');
  const url = new URL('https://www.youtube.com/embed/' + test.id);
  url.searchParams.set('origin', location.origin);
  url.searchParams.set('enablejsapi', '1');
  url.searchParams.set('playsinline', '1');
  if (test.position > 0) url.searchParams.set('start', String(test.position));
  frame.title = 'YouTube music video';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = url.href;
  test.frame = frame;
  screenArea.append(frame);
  frame.scrollIntoView({block: 'nearest'});
  test.timeout = setTimeout(() => manualPlay(test), 12000);
  connect(test);
}

function openIfReady(test) {
  if (round !== test || test.seconds !== 0 || !test.faceDown || test.frame || document.hidden) return;
  test.gateAt = performance.now();
  logEvent('Countdown complete and face down');
  openVideo(test);
}

function handleOrientation({beta, gamma}) {
  const test = round;
  if (!test || document.hidden) return;
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return;
  const radians = Math.PI / 180;
  const normal = Math.cos(beta * radians) * Math.cos(gamma * radians);
  const wasFaceDown = test.faceDown;
  test.faceDown = normal < (test.frame ? -0.65 : -0.85);
  if (test.faceDown !== wasFaceDown) logEvent(test.faceDown ? 'Face down detected' : 'Face up detected');
  if (test.frame && !test.faceDown) {
    pauseOnPickup(test);
  } else {
    openIfReady(test);
  }
}

async function start() {
  const song = songs[currentSong];
  if (!song) return;
  hideAnswer();
  answerButton.disabled = true;
  nextSong.disabled = true;
  logEvent('Countdown requested');
  const test = {id: song.youtubeId, seconds: 3, faceDown: false, position: 0};
  round = test;
  action.textContent = 'Cancel';
  try {
    if (typeof window.DeviceOrientationEvent?.requestPermission === 'function' &&
        await window.DeviceOrientationEvent.requestPermission() !== 'granted') {
      if (round === test) finish('Motion permission needed', 'Allow motion access to start playback face down.');
      return;
    }
  } catch {
    if (round === test) finish('Motion unavailable', 'Check motion permissions in your browser.');
    return;
  }
  if (round !== test) return;
  message('Flip your phone', 'Keep this page open and the screen awake.');
  count.textContent = test.seconds;
  count.hidden = false;
  test.countdown = setInterval(() => {
    if (round !== test) return;
    test.seconds -= 1;
    if (test.seconds > 0) {
      count.textContent = test.seconds;
      return;
    }
    clearInterval(test.countdown);
    logEvent('Countdown zero');
    if (!test.faceDown) {
      count.textContent = '0';
      message('Waiting for the flip', 'Turn your phone face down to start playback.');
    }
    openIfReady(test);
  }, 1000);
}

function suspendPlayback() {
  if (!round) return;
  round.faceDown = false;
  if (round.frame) pauseOnPickup(round);
}

action.addEventListener('click', () => {
  if (!round) start();
  else finish(round.seconds === 0 ? 'Stopped' : 'Cancelled', 'Tap below to try again.');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendPlayback();
});
window.addEventListener('deviceorientation', handleOrientation);
window.addEventListener('pagehide', suspendPlayback);
try {
  const saved = JSON.parse(sessionStorage.getItem(bookmarkKey));
  const index = songs.findIndex(song => song.youtubeId === saved?.id);
  if (index >= 0 && Number.isSafeInteger(saved.position) && saved.position >= 0) {
    currentSong = index;
    nextSong.disabled = true;
    round = {id: saved.id, seconds: 0, faceDown: false, position: saved.position};
    action.textContent = 'End round';
    message('Paused', 'Turn your phone face down to continue.');
  }
} catch { /* Start normally if storage is unavailable. */ }
if (!songs.length) {
  action.disabled = true;
  message('No YouTube songs', 'Add a card with a YouTube video ID in your deck.');
}

window.onYouTubeIframeAPIReady = () => {
  logEvent('Iframe API available');
  if (round) connect(round);
};
const api = document.createElement('script');
api.src = 'https://www.youtube.com/iframe_api';
document.head.append(api);

if (scannedId && pageUrl.searchParams.get('countdown') === '1') {
  // The scan starts one round. Reloads keep the selected video and bookmark.
  pageUrl.searchParams.delete('countdown');
  history.replaceState(history.state, '', pageUrl);
  if (!round) start();
}
