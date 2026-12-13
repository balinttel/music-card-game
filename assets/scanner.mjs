const form = document.getElementById('card-form');
const section = document.getElementById('scan');
const start = document.getElementById('scan-start');
const stop = document.getElementById('scan-stop');
const video = document.getElementById('scan-video');
const photo = document.getElementById('scan-file');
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
  start.disabled = false;
  stop.disabled = true;
}

function readImage(source, width, height) {
  const scale = Math.min(1, 960 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return window.jsQR(image.data, image.width, image.height)?.data;
}

function applyScan(payload) {
  const spotify = /^spotify:track:([A-Za-z0-9]{22})$/.exec(payload);
  const value = spotify ? 'https://open.spotify.com/track/' + spotify[1] : payload;
  if (/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}(?:[/?#]|$)/.test(value)) {
    form.elements.namedItem('spotifyUrl').value = value;
    status.textContent = 'Spotify track added to the form. Review the card before saving.';
  } else if (/^https:\/\/api\.qrsong\.io\/qr2\/\d+\/\d+$/.test(value)) {
    form.elements.namedItem('qrPayload').value = value;
    status.textContent = 'QRSong URL added to the form. Review the card before saving.';
  } else {
    status.textContent = 'QR decoded. No supported Spotify track or QRSong URL was found.';
  }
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
  closeCamera();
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
    status.textContent = 'Could not read that image.';
  } finally { photo.value = ''; }
});

section.addEventListener('toggle', () => {
  if (!section.open) closeCamera();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) closeCamera();
});
window.addEventListener('pagehide', closeCamera);
