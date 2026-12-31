const cacheName = 'myster-shell-v46';
const shell = ['./', './index.html', './assets/icon.svg', './deck.html', './decks/myster-starter.csv', './manifest.webmanifest', './assets/icon-192.png',
  './assets/icon-512.png', './assets/style.css', './assets/shared-library.mjs', './assets/canonical.js', './assets/register.mjs', './assets/navigation.mjs', './assets/deck-grid.mjs', './assets/room-playback.mjs', './assets/round-actions.mjs', './assets/library-lock.mjs', './assets/pairing.mjs', './assets/pair-dialog.mjs', './assets/playlist.mjs', './assets/qrsong-playlist.mjs',
  './youtube.html', './assets/youtube.mjs', './assets/youtube.css', './manage.html', './print.html', './classical-print.html', './assets/print.mjs', './assets/print-worker.mjs', './assets/manage.mjs', './scan.html', './scan-image.html', './assets/scanner.mjs', './assets/qr-reader.mjs', './assets/scan-target.mjs', './assets/vendor/jsqr.min.js', './assets/vendor/papaparse.js', './assets/cards.mjs', './assets/bingo.mjs', './assets/deck-mix.mjs', './assets/deck-picker.mjs', './assets/deck-details.mjs', './assets/starter.mjs', './assets/qr-deck.mjs', './assets/music-link.mjs', './decks/myster-base-decks.json', './assets/vendor/qrcode.mjs'];
const urls = new Set(shell.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('myster-shell-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') url.search = '';
  if (!urls.has(url.href)) return;
  event.respondWith((async () => {
    try {
      return await fetch(request);
    } catch (error) {
      const cached = await caches.open(cacheName).then(cache => cache.match(url.href));
      if (cached) return cached;
      throw error;
    }
  })());
});
