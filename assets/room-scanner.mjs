import { loadDecoder, readImage } from './qr-reader.mjs';

export function openRoomScanner(title, prompt, accept, onAccepted = () => {}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'room-sheet room-scanner';
  dialog.setAttribute('aria-label', title);
  const heading = document.createElement('h2');
  heading.textContent = title;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Opening camera…';
  const video = document.createElement('video');
  video.muted = video.playsInline = video.autoplay = true;
  video.hidden = true;
  const label = document.createElement('label');
  label.textContent = 'Choose a QR image';
  const image = document.createElement('input');
  image.type = 'file';
  image.accept = 'image/*';
  label.append(image);
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.onclick = () => dialog.close();
  dialog.append(heading, status, video, label, close);
  document.body.append(dialog);
  dialog.showModal();

  let stream, frame, busy, accepted;
  function stopCamera() {
    clearTimeout(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    video.srcObject = null;
    video.hidden = true;
  }
  function onVisibilityChange() {
    if (!document.hidden) return;
    stopCamera();
    status.textContent = 'Camera stopped. Choose an image or reopen the scanner.';
  }
  document.addEventListener('visibilitychange', onVisibilityChange);
  dialog.addEventListener('close', () => {
    stopCamera();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    dialog.remove();
    if (accepted) onAccepted();
  }, { once: true });

  async function submit(value) {
    if (!value || busy || !dialog.open) return;
    busy = true;
    try {
      const error = await accept(value.trim());
      if (!dialog.open) return;
      if (error) status.textContent = error;
      else {
        accepted = true;
        dialog.close();
      }
    } catch { status.textContent = 'Could not use that QR. Try again.'; }
    finally { busy = false; }
  }
  async function frameReady() {
    if (!dialog.open || !stream) return;
    if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
      await submit(readImage(video, video.videoWidth, video.videoHeight));
    }
    if (dialog.open && stream) frame = setTimeout(frameReady, 160);
  }
  image.onchange = async () => {
    const file = image.files[0];
    image.value = '';
    if (!file) return;
    try {
      await loadDecoder();
      const bitmap = await createImageBitmap(file);
      try {
        const value = readImage(bitmap, bitmap.width, bitmap.height);
        if (value) await submit(value);
        else status.textContent = 'No QR code found in that image.';
      } finally { bitmap.close(); }
    } catch { status.textContent = 'Could not read that image.'; }
  };

  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment' } });
      if (!dialog.open || document.hidden) return stopCamera();
      await loadDecoder();
      if (!dialog.open || !stream) return;
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      status.textContent = prompt;
      frame = setTimeout(frameReady, 160);
    } catch {
      stopCamera();
      status.textContent = 'Camera unavailable. Choose a QR image or close the scanner.';
    }
  })();
}
