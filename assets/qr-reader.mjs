let decoder;
export function loadDecoder() {
  if (window.jsQR) return Promise.resolve();
  decoder ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.onload = resolve;
    script.onerror = () => { decoder = null; reject(new Error('Cannot load the QR reader.')); };
    script.src = 'assets/vendor/jsqr.min.js';
    document.head.append(script);
  });
  return decoder;
}

let canvas, ctx;
export function readImage(source, width, height) {
  if (!canvas) {
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });
  }
  const scale = Math.min(1, 960 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return window.jsQR(image.data, image.width, image.height)?.data;
}
