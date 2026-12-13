import { getCards } from './cards.mjs';
import { resolveScan } from './scan-target.mjs';

const status = document.getElementById('scan-status');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

function readImage(source, width, height) {
  const scale = Math.min(1, 960 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return window.jsQR(image.data, image.width, image.height)?.data;
}

function applyScan(payload) {
  const result = resolveScan(payload, getCards());
  if (!result.videoId) {
    status.textContent = result.message;
    return;
  }
  status.textContent = 'Code read. Opening YouTube mode…';
  const destination = new URL('youtube.html', location.href);
  destination.searchParams.set('video', result.videoId);
  destination.searchParams.set('countdown', '1');
  try { sessionStorage.removeItem('myster.youtube.bookmark.' + result.videoId); } catch {}
  location.assign(destination);
}

function setupCamera(video) {
  const retry = document.getElementById('scan-start');
  const stop = document.getElementById('scan-stop');
  const hint = document.getElementById('scan-hint');
  let stream;
  let generation = 0;
  let frameTimer;
  let pending = false;
  let autoOpen = true;

  function closeCamera() {
    generation++;
    pending = false;
    clearTimeout(frameTimer);
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    video.srcObject = null;
    video.hidden = true;
    hint.hidden = false;
    stop.hidden = true;
  }

  function showRetry(message) {
    autoOpen = false;
    closeCamera();
    retry.hidden = false;
    status.textContent = message;
  }

  function scanFrame() {
    if (!stream || document.hidden) return;
    if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
      const payload = readImage(video, video.videoWidth, video.videoHeight);
      if (payload) {
        autoOpen = false;
        closeCamera();
        retry.hidden = false;
        applyScan(payload);
        return;
      }
    }
    frameTimer = setTimeout(scanFrame, 200);
  }

  async function openCamera() {
    if (!autoOpen || pending || stream || document.hidden) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      showRetry('Camera access is unavailable in this browser view. Open the scanner in Chrome or scan an image.');
      return;
    }
    pending = true;
    const attempt = ++generation;
    retry.hidden = true;
    stop.hidden = false;
    status.textContent = 'Waiting for camera permission…';
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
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
      video.muted = true;
      video.srcObject = stream;
      video.hidden = false;
      hint.hidden = true;
      await video.play();
      if (attempt !== generation) return;
      status.textContent = 'Point the camera at the QR code.';
      scanFrame();
    } catch (error) {
      if (attempt !== generation) return;
      const message = {
        NotAllowedError: 'Camera permission is blocked. Allow camera access for this site in Chrome and retry, or scan an image.',
        NotFoundError: 'No camera was found. You can scan an image instead.',
        NotReadableError: 'The camera is busy or unavailable. Close other camera apps and retry.',
      }[error.name];
      showRetry(message ?? 'Could not open the camera. Retry or scan an image.');
    }
  }

  retry.addEventListener('click', () => {
    autoOpen = true;
    openCamera();
  });
  stop.addEventListener('click', () => showRetry('Camera stopped.'));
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
  status.textContent = 'Reading image…';
  const attempt = ++imageRequest;
  try {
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
