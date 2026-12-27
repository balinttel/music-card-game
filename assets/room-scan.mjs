import { playLink } from './music-link.mjs';
import { loadDecoder, readImage } from './qr-reader.mjs';

export function scanRoomSong(payload, start) {
  const dialog = document.createElement('dialog');
  dialog.className = 'room-sheet room-scanner';
  const heading = document.createElement('h2');
  heading.textContent = 'Scan & play';
  dialog.setAttribute('aria-label', heading.textContent);
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.onclick = () => dialog.close();
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Opening camera…';
  const video = document.createElement('video');
  video.muted = video.playsInline = video.autoplay = true;
  video.hidden = true;
  dialog.append(heading, status, video, close);
  document.body.append(dialog);
  dialog.showModal();

  let stream, frame;
  function stopCamera() {
    clearTimeout(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    video.srcObject = null;
    video.hidden = true;
  }
  function onVisibilityChange() {
    if (document.hidden && stream) {
      stopCamera();
      status.textContent = 'Camera stopped. Close this window and tap Scan & play to resume.';
    }
  }
  function onAppFallback() {
    if (location.hash !== '#scan-song') return;
    history.replaceState(null, '', location.pathname + location.search);
    status.textContent = 'QRSong did not open from this link. Open the QRSong app directly and scan the song QR on the TV.';
  }
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('hashchange', onAppFallback);
  dialog.addEventListener('close', () => {
    stopCamera();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('hashchange', onAppFallback);
    dialog.remove();
  }, { once: true });

  const handoff = playLink(payload);
  if (!handoff) {
    status.textContent = 'Use Android with QRSong installed, or scan in QRSong and start the timer manually.';
    return;
  }

  async function frameReady() {
    if (!dialog.open || !stream) return;
    if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
      const code = readImage(video, video.videoWidth, video.videoHeight)?.trim();
      if (code === payload) {
        stopCamera();
        status.textContent = 'Starting the room timer…';
        const accepted = await start(code);
        if (!dialog.open) return;
        if (!accepted) {
          status.textContent = 'The timer did not start. Close this window and scan the current song again.';
          return;
        }
        status.textContent = 'Timer started. Tap Open QRSong to play the song.';
        handoff.textContent = 'Open QRSong';
        close.textContent = 'Back to game';
        // Android requires a tap for intent links. Its fallback must stay in
        // this tab, where the room session is stored.
        dialog.insertBefore(handoff, close);
        return;
      }
      if (code) status.textContent = 'That QR is for a different song. Scan the song on the TV.';
    }
    frame = setTimeout(frameReady, 160);
  }

  async function openCamera() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment' } });
      if (!dialog.open || document.hidden) {
        stopCamera();
        return;
      }
      await loadDecoder();
      if (!dialog.open || !stream) return;
      video.srcObject = stream;
      video.hidden = false;
      status.textContent = 'Point at the song QR on the TV.';
      await video.play();
      frame = setTimeout(frameReady, 160);
    } catch {
      stopCamera();
      status.textContent = 'Camera unavailable. Try Chrome, or scan in QRSong and start the timer manually.';
    }
  }
  openCamera();
}
