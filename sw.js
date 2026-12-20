const cacheName = 'myster-shell-v13';
const shell = ['./', './deck.html', './decks/myster-starter.csv', './manifest.webmanifest', './assets/icon-192.png',
  './assets/icon-512.png', './assets/style.css', './assets/register.mjs',
  './youtube.html', './assets/youtube.mjs', './assets/youtube.css', './manage.html', './print.html', './assets/print.mjs', './assets/manage.mjs', './scan.html', './scan-image.html', './assets/scanner.mjs', './assets/scan-target.mjs', './assets/vendor/jsqr.min.js', './assets/vendor/papaparse.js', './assets/cards.mjs', './assets/starter.mjs', './assets/qr-deck.mjs', './assets/vendor/qrcode.mjs'];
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
  if (request.method !== 'GET' || !urls.has(request.url)) return;
  event.respondWith((async () => {
    try {
      return await fetch(request);
    } catch (error) {
      const cached = await caches.open(cacheName).then(cache => cache.match(request));
      if (cached) return cached;
      throw error;
    }
  })());
});
