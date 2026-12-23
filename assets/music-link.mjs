// Only provider-issued cards have a documented HTTPS app association.
// For plain Spotify tracks Android Chrome can ask the installed app to
// handle ACTION_VIEW. Chrome returns here if the app has no matching filter.
export function musicLink(payload, android, page) {
  if (/^https:\/\/api\.qrsong\.io\/qr2\/\d+\/\d+$/.test(payload)) {
    return { href: payload, label: 'Open in QRSong' };
  }
  const track = /^https:\/\/open\.spotify\.com\/track\/([A-Za-z0-9]{22})$/.exec(payload);
  if (!android || !track) return null;
  const fallback = new URL(page);
  fallback.hash = 'scan-song';
  const href = 'intent://open.spotify.com/track/' + track[1] +
    '#Intent;scheme=https;package=nl.rickgroenewegen.qrsong;S.browser_fallback_url=' +
    encodeURIComponent(fallback.href) + ';end';
  return { href, label: 'Try QRSong on Android' };
}

export function playLink(payload) {
  const link = musicLink(payload, /Android/i.test(navigator.userAgent), location.href);
  if (!link) return null;
  const anchor = document.createElement('a');
  anchor.href = link.href;
  anchor.className = 'button';
  anchor.textContent = link.label;
  anchor.rel = 'noreferrer';
  return anchor;
}

// Render into a fresh element for each request. A late worker response
// cannot replace the card after Next, Reveal or an invitation rotation.
export function songQR(content, description, className = 'tile') {
  const tile = document.createElement('div');
  tile.className = className;
  let worker;
  function show(svg) {
    tile.innerHTML = svg;
    tile.firstElementChild.setAttribute('aria-label', description);
  }
  async function fallback() {
    worker?.terminate();
    try {
      const { makeCode } = await import('./print-worker.mjs');
      show(makeCode(content));
    } catch { tile.textContent = 'Cannot load the QR code. Reload this page.'; }
  }
  try {
    worker = new Worker(new URL('./print-worker.mjs', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      worker.terminate();
      show(data);
    };
    worker.onerror = fallback;
    worker.postMessage(content);
  } catch { fallback(); }
  return tile;
}
