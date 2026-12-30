export const sharedLibrary = typeof window !== 'undefined' &&
  location.origin === 'https://myster-phone-beta.balynth.chatgpt.site';

const cacheKey = 'myster.shared-library.snapshot.v1';
export const selectionKey = 'myster.shared-library.active';
let snapshot = { revision: 0, library: null };
let pin;
let expires = 0;
let ready = false;

if (sharedLibrary) {
  try {
    snapshot = JSON.parse(localStorage.getItem(cacheKey)) ?? snapshot;
  } catch { /* A missing cache is normal on a new device. */ }
  try {
    const response = await fetch('/api/library', { signal: AbortSignal.timeout(4000), cache: 'no-store' });
    if (response.ok) {
      snapshot = await response.json();
      ready = true;
      cacheSnapshot();
    }
  } catch { /* Use the last shared read-only library if offline. */ }
}

function cacheSnapshot() {
  try { localStorage.setItem(cacheKey, JSON.stringify(snapshot)); } catch { /* Memory still holds the snapshot. */ }
}

export function readSharedLibrary() { return snapshot.library; }
export function sharedLocked() { return !pin || Date.now() >= expires; }
export function lockShared() { pin = undefined; expires = 0; }
export function extendShared() { if (!sharedLocked()) expires = Date.now() + 300_000; }

async function send(method, code, body) {
  if (!ready) throw new Error('The shared library is offline. Reopen the library and try again.');
  const response = await fetch('/api/library', {
    method, signal: AbortSignal.timeout(5000), cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Myster-Edit-Pin': code },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'Could not save the shared library.');
  return result;
}

export async function unlockShared(code) {
  await send('POST', code, {});
  pin = code;
  extendSharedSession();
}

function extendSharedSession() { expires = Date.now() + 300_000; }

export async function writeSharedLibrary(library) {
  if (sharedLocked()) throw new Error('Unlock edits before saving.');
  snapshot = await send('PUT', pin, { library, revision: snapshot.revision });
  cacheSnapshot();
}
