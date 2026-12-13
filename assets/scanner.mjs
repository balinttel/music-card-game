import { getCards } from './cards.mjs';
import { resolveScan } from './scan-target.mjs';

const start = document.getElementById('scan-start');
const stop = document.getElementById('scan-stop');
const video = document.getElementById('scan-video');
const photo = document.getElementById('scan-file');
const hint = document.getElementById('scan-hint');
const status = document.getElementById('scan-status');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let stream;
let generation = 0;
let frameTimer;

function closeCamera() {
  generation++;
  clearTimeout(frameTimer);
  stream?.getTracks().forEach(track => track.stop());
  stream = undefined;
  video.srcObject = null;
  video.hidden = true;
  hint.hidden = false;
  start.disabled = false;
  stop.disabled = true;
  stop.hidden = true;
}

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
  try { sessionStorage.removeItem('myster.youtube.bookmark.' + result.videoId); } catch {}
  location.assign(destination);
}

function scanFrame() {
  if (!stream) return;
  if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
    const payload = readImage(video, video.videoWidth, video.videoHeight);
    if (payload) {
      closeCamera();
      applyScan(payload);
      return;
    }
  }
  frameTimer = setTimeout(scanFrame, 200);
}

start.addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'Camera access requires HTTPS. You can scan an image instead.';
    return;
  }
  const attempt = ++generation;
  start.disabled = true;
  stop.disabled = false;
  stop.hidden = false;
  status.textContent = 'Waiting for camera permission…';
  try {
    const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    if (attempt !== generation || document.hidden) {
      opened.getTracks().forEach(track => track.stop());
      if (attempt === generation) closeCamera();
      return;
    }
    stream = opened;
    video.srcObject = stream;
    video.hidden = false;
    hint.hidden = true;
    await video.play();
    if (attempt !== generation) return;
    status.textContent = 'Point the camera at the QR code.';
    scanFrame();
  } catch {
    if (attempt !== generation) return;
    closeCamera();
    status.textContent = 'Could not open the camera. Check permissions or scan an image.';
  }
});

stop.addEventListener('click', () => {
  closeCamera();
  status.textContent = 'Camera stopped.';
});
photo.addEventListener('change', async () => {
  const file = photo.files[0];
  if (!file) return;
  photo.value = '';
  closeCamera();
  status.textContent = 'Reading image…';
  const attempt = generation;
  try {
    const bitmap = await createImageBitmap(file);
    try {
      if (attempt !== generation) return;
      const payload = readImage(bitmap, bitmap.width, bitmap.height);
      if (payload) applyScan(payload);
      else status.textContent = 'No QR code found in that image.';
    } finally { bitmap.close(); }
  } catch {
    if (attempt === generation) status.textContent = 'Could not read that image.';
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) closeCamera();
});
window.addEventListener('pagehide', closeCamera);
