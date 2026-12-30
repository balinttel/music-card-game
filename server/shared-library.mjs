import { normalizeLibrary } from '../assets/cards.mjs';

const limits = { bytes: 1_500_000, attempts: 20, windowMs: 60_000 };
const utf8 = new TextEncoder();
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Send a JSON library.');
  const decoder = new TextDecoder();
  let length = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limits.bytes) {
      await reader.cancel();
      throw new Error('The library is too large to save online.');
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

export async function libraryResponse(request, db, secret) {
  try {
    if (request.method === 'GET') {
      const row = await db.prepare('SELECT revision, state FROM shared_library WHERE id=1').first();
      return json({ revision: row?.revision ?? 0, library: row ? JSON.parse(row.state) : null });
    }
    if (!['POST', 'PUT'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
    if (request.headers.get('Origin') !== new URL(request.url).origin ||
        request.headers.get('Content-Type') !== 'application/json') {
      return json({ error: 'Send a same-site JSON request.' }, 403);
    }
    if (!/^\d{12}$/.test(secret ?? '')) return json({ error: 'The site edit PIN is not configured.' }, 503);
    const pin = request.headers.get('X-Myster-Edit-Pin');
    if (!/^\d{12}$/.test(pin ?? '')) return json({ error: 'Enter the 12-digit edit PIN.' }, 403);
    const id = 'deck-pin:' + (request.headers.get('CF-Connecting-IP') || 'unknown');
    const window = Math.floor(Date.now() / limits.windowMs);
    const attempt = await db.prepare(`INSERT INTO admission (id, window, count) VALUES (?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET window=excluded.window,
      count=CASE WHEN window=excluded.window THEN count+1 ELSE 1 END
      WHERE window < excluded.window OR (window=excluded.window AND count < ?) RETURNING count`)
      .bind(id, window, limits.attempts).first();
    if (!attempt) return json({ error: 'Too many edit PIN attempts. Try again in a minute.' }, 429);
    if (!crypto.subtle.timingSafeEqual(utf8.encode(pin), utf8.encode(secret))) {
      return json({ error: 'Incorrect PIN.' }, 403);
    }
    if (request.method === 'POST') return json({ unlocked: true });

    let input, library;
    try {
      input = await readBody(request);
      if (!Number.isSafeInteger(input?.revision) || input.revision < 0) throw new Error('Reload the library before saving.');
      library = normalizeLibrary(input.library);
    } catch (error) { return json({ error: error.message }, 400); }
    const state = JSON.stringify(library);
    const change = input.revision === 0
      ? await db.prepare('INSERT INTO shared_library (id, revision, state) VALUES (1, 1, ?) ON CONFLICT(id) DO NOTHING')
        .bind(state).run()
      : await db.prepare('UPDATE shared_library SET revision=revision+1, state=? WHERE id=1 AND revision=?')
        .bind(state, input.revision).run();
    if (!change.meta.changes) return json({ error: 'The library changed on another device. Reload before saving.' }, 409);
    return json({ revision: input.revision + 1, library });
  } catch {
    return json({ error: 'The shared library is unavailable. Try again shortly.' }, 503);
  }
}
