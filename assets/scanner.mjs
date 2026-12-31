import { getLibrary } from './cards.mjs';
import { loadBaseDecks } from './deck-picker.mjs';
import { resolveScan } from './scan-target.mjs';
import { loadDecoder, readImage } from './qr-reader.mjs';

const status = document.getElementById('scan-status');
const linkCard = document.getElementById('link-card');
const inputPanel = document.getElementById('scan-input');
const playbackPanel = document.getElementById('scan-playback');
const nextCard = document.getElementById('scan-next');
const prepare = new URL(location.href).searchParams.get('prepare') !== '0';
const cards = getLibrary().decks.flatMap(deck => deck.cards);
loadBaseDecks().then(decks => {
  for (const deck of decks) cards.push(...deck.cards);
}).catch(() => { /* Saved and direct video links work without the catalogue. */ });
let player;
let resumeCamera;
let lastVideo;

if (!prepare) {
  for (const link of document.querySelectorAll('a[href="scan.html"], a[href="scan-image.html"]')) {
    link.href += '?prepare=0';
  }
}

function showUnmapped(payload, result) {
  status.textContent = result.message;
  linkCard.hidden = true;
  try {
    const qr = new URL(payload.trim());
    if (qr.protocol !== 'https:' || qr.username || qr.password || !/^[\x21-\x7e]{1,500}$/.test(payload.trim())) return;
    const editor = new URL('manage.html', location.href);
    editor.searchParams.set('qr', payload.trim());
    linkCard.href = editor.href;
    linkCard.hidden = false;
  } catch { /* Non-URL codes do not have a supported card mapping. */ }
}

function applyScan(payload, result = resolveScan(payload, cards)) {
  if (!result.videoId) {
    showUnmapped(payload, result);
    return;
  }
  if (player) return;
  lastVideo = result.videoId;
  const destination = new URL('youtube.html', location.href);
  destination.searchParams.set('video', result.videoId);
  destination.searchParams.set('scan-player', '1');
  destination.searchParams.set('arm', '1');
  if (!prepare) destination.searchParams.set('prepare', '0');
  const key = prepare ? 'myster.early.bookmark.' : 'myster.youtube.bookmark.';
  try { sessionStorage.removeItem(key + result.videoId); } catch { /* A fresh scan can start without storage. */ }
  player = document.createElement('iframe');
  player.title = 'Scanned card playback';
  player.allow = 'autoplay; encrypted-media; accelerometer; gyroscope; picture-in-picture; fullscreen';
  player.src = destination.href;
  nextCard.before(player);
  inputPanel.hidden = true;
  playbackPanel.hidden = false;
  playbackPanel.scrollIntoView({ block: 'nearest' });
}

function returnToScanner() {
  if (!player) return;
  player.remove();
  player = null;
  playbackPanel.hidden = true;
  inputPanel.hidden = false;
  linkCard.hidden = true;
  status.textContent = 'Ready for the next card.';
  if (resumeCamera) resumeCamera();
  else document.getElementById('scan-file').focus();
}
nextCard.onclick = returnToScanner;
window.addEventListener('message', event => {
  if (event.origin === location.origin && player && event.source === player.contentWindow &&
      event.data?.type === 'myster-scan-finished') returnToScanner();
});
window.addEventListener('deviceorientation', ({ beta, gamma }) => {
  player?.contentWindow.postMessage({ type: 'myster-scan-tilt', beta, gamma }, location.origin);
});

function setupCamera(video) {
  const hint = document.getElementById('scan-hint');
  const imageFallback = document.getElementById('camera-image');
  let stream;
  let generation = 0;
  let frameTimer;
  let pending = false;
  let autoOpen = true;
  let restartTimer;
  let failures = 0;
  let lastFrameTime = -1;
  let lastAdvance = 0;
  let feedbackUntil = 0;
  let clearFrames = 0;

  function closeCamera() {
    generation++;
    pending = false;
    clearTimeout(frameTimer);
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    video.srcObject = null;
    video.hidden = true;
    hint.hidden = false;
    clearTimeout(restartTimer);
  }

  function cameraError(message, recoverable = false) {
    closeCamera();
    autoOpen = recoverable;
    hint.textContent = message;
    if (imageFallback) imageFallback.hidden = false;
    status.textContent = '';
    if (recoverable && !document.hidden) {
      const delay = Math.min(8000, 1000 * 2 ** failures++);
      restartTimer = setTimeout(openCamera, delay);
    }
  }

  function scanFrame() {
    if (!stream || document.hidden) return;
    const now = performance.now();
    if (video.currentTime !== lastFrameTime) {
      lastFrameTime = video.currentTime;
      lastAdvance = now;
    } else if (now - lastAdvance > 5000) {
      cameraError('Camera interrupted. Reconnecting…', true);
      return;
    }
    if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
      const payload = readImage(video, video.videoWidth, video.videoHeight);
      if (payload) {
        clearFrames = 0;
        const result = resolveScan(payload, cards);
        if (result.videoId) {
          if (lastVideo === result.videoId) {
            status.textContent = 'Move the previous card away, then scan the next one.';
            frameTimer = setTimeout(scanFrame, 160);
            return;
          }
          autoOpen = false;
          closeCamera();
          applyScan(payload, result);
          return;
        }
        showUnmapped(payload, result);
        feedbackUntil = now + 2000;
      } else {
        if (++clearFrames === 2 && lastVideo) {
          lastVideo = undefined;
          status.textContent = 'Point the camera at the QR code.';
        }
        if (now > feedbackUntil && feedbackUntil) {
          if (linkCard.hidden) status.textContent = 'Point the camera at the QR code.';
          feedbackUntil = 0;
        }
      }
    }
    frameTimer = setTimeout(scanFrame, 160);
  }

  async function openCamera() {
    if (!autoOpen || pending || stream || player || document.hidden) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraError('Camera access is unavailable in this browser view. Open the scanner in Chrome or scan an image.');
      return;
    }
    pending = true;
    const attempt = ++generation;
    clearTimeout(restartTimer);
    hint.textContent = 'Opening camera…';
    status.textContent = 'Waiting for camera permission…';
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      try { await loadDecoder(); }
      catch (error) {
        opened.getTracks().forEach(track => track.stop());
        throw error;
      }
      if (attempt !== generation) {
        opened.getTracks().forEach(track => track.stop());
        return;
      }
      pending = false;
      if (document.hidden) {
        opened.getTracks().forEach(track => track.stop());
        status.textContent = 'Camera will open when you return to this page.';
        return;
      }
      stream = opened;
      opened.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (attempt === generation) cameraError('Camera interrupted. Reconnecting…', true);
      });
      video.muted = true;
      video.srcObject = stream;
      video.hidden = false;
      hint.hidden = true;
      if (imageFallback) imageFallback.hidden = true;
      await video.play();
      if (attempt !== generation) return;
      status.textContent = 'Point the camera at the QR code.';
      failures = 0;
      lastAdvance = performance.now();
      scanFrame();
    } catch (error) {
      if (attempt !== generation) return;
      const message = {
        NotAllowedError: 'Camera permission is blocked. Allow camera access for this site in Chrome, then reload.',
        NotFoundError: 'No camera was found. You can scan an image instead.',
        NotReadableError: 'The camera is busy or unavailable. Reconnecting…',
      }[error.name];
      cameraError(message ?? 'Could not open the camera. Reconnecting…', !['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(error.name));
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Permission UI can briefly hide the page while getUserMedia is pending.
      if (stream) {
        closeCamera();
        status.textContent = 'Camera paused while this page is hidden.';
      }
    } else openCamera();
  });
  window.addEventListener('pagehide', closeCamera);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      autoOpen = true;
      openCamera();
    }
  });
  resumeCamera = () => {
    autoOpen = true;
    openCamera();
  };
  openCamera();
}

const video = document.getElementById('scan-video');
if (video) setupCamera(video);

const photo = document.getElementById('scan-file');
let imageRequest = 0;
photo?.addEventListener('change', async () => {
  const file = photo.files[0];
  if (!file) return;
  photo.value = '';
  linkCard.hidden = true;
  status.textContent = 'Reading image…';
  const attempt = ++imageRequest;
  try {
    await loadDecoder();
    const bitmap = await createImageBitmap(file);
    try {
      if (attempt !== imageRequest) return;
      const payload = readImage(bitmap, bitmap.width, bitmap.height);
      if (payload) applyScan(payload);
      else status.textContent = 'No QR code found in that image.';
    } finally { bitmap.close(); }
  } catch {
    if (attempt === imageRequest) status.textContent = 'Could not read that image.';
  }
});
