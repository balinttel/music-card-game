import { sharedLibrary, sharedLocked, lockShared, extendShared, unlockShared } from './shared-library.mjs';
// A local guard against edits during play. It does not encrypt the library.
export const lockKey = 'myster.library.pin.v1';
let unlockedRecord = null;
let expires = 0;
let failures = 0;
let nextTry = 0;

export function hasPin() {
  if (sharedLibrary) return true;
  try { return localStorage.getItem(lockKey) !== null; }
  catch { return false; }
}

export function isLocked() {
  if (sharedLibrary) return sharedLocked();
  let record;
  try { record = localStorage.getItem(lockKey); }
  catch { return true; }
  return record !== null && (unlockedRecord !== record || Date.now() >= expires);
}

export function lock() {
  if (sharedLibrary) lockShared();
  unlockedRecord = null;
  expires = 0;
}

export function extendSession() {
  if (sharedLibrary) extendShared();
  if (unlockedRecord && !isLocked()) expires = Date.now() + 5 * 60_000;
}

async function verifier(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: new Uint8Array(salt), iterations: 600000, hash: 'SHA-256',
  }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export async function setPin(pin) {
  if (!/^\d{6,12}$/.test(pin)) throw new Error('Use 6 to 12 digits.');
  const salt = [...crypto.getRandomValues(new Uint8Array(16))];
  const hash = await verifier(pin, salt);
  if (hasPin()) throw new Error('A PIN is already set.');
  localStorage.setItem(lockKey, JSON.stringify({ salt, hash }));
  lock();
}

export async function checkPin(pin, remove = false) {
  if (sharedLibrary) {
    if (remove) throw new Error('The shared edit PIN is managed on the server.');
    return unlockShared(pin);
  }
  if (Date.now() < nextTry) throw new Error('Please wait a few seconds before trying again.');
  const record = localStorage.getItem(lockKey);
  const { salt, hash } = JSON.parse(record);
  if (await verifier(pin, salt) !== hash) {
    if (++failures >= 3) nextTry = Date.now() + 10000;
    throw new Error('Incorrect PIN.');
  }
  if (record !== localStorage.getItem(lockKey)) throw new Error('PIN changed. Try again.');
  failures = 0;
  if (remove) {
    localStorage.removeItem(lockKey);
    lock();
  } else {
    unlockedRecord = record;
    expires = Date.now() + 5 * 60_000;
  }
}
