// Dependency-free room host. No saved accounts or on-disk game data.
import { createServer } from 'node:http';
import { isIP } from 'node:net';
import { networkInterfaces } from 'node:os';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rooms } from './api.mjs';
import { GameError, check } from './game.mjs';

const root = new URL('../', import.meta.url);
const types = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.csv': 'text/csv', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' };
const addresses = () => Object.values(networkInterfaces()).flat().filter(ip => ip.family === 'IPv4' && !ip.internal).map(ip => ip.address);

// Admission attempts include bad codes. Gameplay and reconnect polls use a separate path.
function admissionLimits() {
  const attempts = new Map();
  return (action, address, now) => {
    const id = action + ':' + address;
    let bucket = attempts.get(id);
    if (!bucket || bucket.until <= now) {
      if (!attempts.has(id) && attempts.size >= 4096) {
        for (const [id, entry] of attempts) if (entry.until <= now) attempts.delete(id);
        if (attempts.size >= 4096) return false;
      }
      bucket = { until: now + 60_000, count: 0 };
      attempts.set(id, bucket);
    }
    return ++bucket.count <= (action === 'join' ? 40 : 8);
  };
}

export function startServer(clock = Date.now, { publicOrigin, previewHost, testing = process.env.MYSTER_PLAYTEST === '1' } = {}) {
  const publicUrl = publicOrigin ? new URL(publicOrigin) : null;
  if (publicUrl && (publicUrl.protocol !== 'https:' || publicOrigin !== publicUrl.origin)) {
    throw new Error('MYSTER_PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash.');
  }
  if (previewHost && !/^[a-z0-9]+--[0-9]+--preview\.chatgpt\.site$/.test(previewHost)) {
    throw new Error('CODEX_PREVIEW_HOST must be the configured Cloud preview hostname.');
  }
  const previewOrigin = previewHost ? 'https://' + previewHost : null;
  const admit = admissionLimits();
  const store = rooms(clock, { testing });
  const network = addresses();
  const hosts = new Set(['localhost', '127.0.0.1', '[::1]', ...network]);
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000, connectionsCheckingInterval: 1000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const base = publicUrl || (previewHost && req.headers.host === previewHost ? previewOrigin : 'http://' + req.headers.host);
      const url = new URL(req.url, base);
      const allowed = publicUrl ? url.origin === publicUrl.origin : hosts.has(url.hostname) || url.origin === previewOrigin;
      if (url.host !== req.headers.host || !allowed) return res.writeHead(403).end();
      // Retain links to the old static preview while serving the current app at the root.
      const legacy = previewOrigin && /^\/(?:library|beta|flip)(?:\/([a-z-]+\.html)?)?$/.exec(url.pathname);
      if (legacy && req.method === 'GET') {
        return res.writeHead(302, { Location: '/' + (legacy[1] || '') + url.search }).end();
      }
      if (url.pathname === '/api/config' && req.method === 'GET') {
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ testing }));
      }
      if (url.pathname === '/api/room') {
        res.setHeader('Content-Type', 'application/json');
        check(req.method === 'POST' && req.headers['content-type'] === 'application/json'
          && (!req.headers.origin || req.headers.origin === url.origin || req.headers.origin === previewOrigin),
        'Send a same-site JSON request.');
        const length = req.headers['content-length'];
        const maxBody = 500000;
        check(length === undefined || (Number(length) > 0 && Number(length) <= maxBody), 'Check your deck size.');
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > maxBody) {
            res.writeHead(413, { Connection: 'close' }).end(JSON.stringify({ error: 'Check your deck size.' }));
            return;
          }
          chunks.push(chunk);
        }
        check(size > 0, 'Check your deck size.');
        const input = JSON.parse(Buffer.concat(chunks).toString());
        const action = input?.action;
        if (action === 'join' || action === 'create') {
          // In HTTPS mode the loopback reverse proxy must overwrite X-Real-IP.
          const peer = req.socket.remoteAddress;
          const fromProxy = publicUrl && (peer === '127.0.0.1' || peer === '::1' || peer === '::ffff:127.0.0.1');
          const forwarded = req.headers['x-real-ip'];
          const address = fromProxy && typeof forwarded === 'string' && isIP(forwarded) ? forwarded : peer;
          if (!admit(action, address, clock())) {
            return res.writeHead(429, { 'Retry-After': '60' }).end(JSON.stringify({ error: 'Too many attempts. Try again in a minute.' }));
          }
        }
        const data = store.request(input);
        // A host on localhost needs a LAN URL for the QR on its screen.
        if (data.me === -1 && previewOrigin) {
          data.joinOrigin = previewOrigin;
        } else if (!publicUrl && data.me === -1 && !network.includes(url.hostname) && network.length) {
          data.joinOrigin = 'http://' + network[0] + ':' + server.address().port;
        }
        res.end(JSON.stringify(data));
        return;
      }
      const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      if (!/^(?:[a-z-]+\.html|sw\.js|manifest\.webmanifest|(?:assets|decks)\/(?:(?:vendor|covers)\/)?[\w.-]+)$/.test(path)
        || !Object.hasOwn(types, extname(path))) return res.writeHead(404).end();
      const file = readFileSync(new URL(path, root));
      if (path === 'youtube.html' && url.searchParams.get('scan-player') === '1') {
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      }
      res.writeHead(200, { 'Content-Type': types[extname(path)] });
      res.end(file);
    } catch (error) {
      if (error instanceof GameError || error instanceof SyntaxError) {
        res.writeHead(400).end(JSON.stringify({ error: error instanceof GameError ? error.message : 'Invalid room request.' }));
      } else res.writeHead(404).end();
    }
  });
  server.on('close', store.stop);
  return server;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 3000);
  const publicOrigin = process.env.MYSTER_PUBLIC_ORIGIN;
  const previewHost = process.env.CODEX_PREVIEW_HOST;
  const server = startServer(Date.now, { publicOrigin, previewHost });
  server.on('error', err => { console.error('Could not start Myster.', err.message); process.exitCode = 1; });
  server.listen(port, publicOrigin ? '127.0.0.1' : '0.0.0.0', () => {
    if (publicOrigin || previewHost) {
      console.log('TV or laptop: ' + (publicOrigin || 'https://' + previewHost) + '/room.html');
      return;
    }
    console.log('Myster is running. Connect all devices to the same private Wi-Fi.\n');
    for (const ip of addresses()) console.log('TV or laptop: http://' + ip + ':' + port + '/room.html');
    if (!addresses().length) console.log('No LAN address found. Connect to Wi-Fi and restart.');
    console.log('\nOpen the TV link above, then let players scan the join code. Keep this window open. Ctrl+C stops the server.');
  });
}
