import { cardPayload } from './cards.mjs';

const fold = value => String(value ?? '').normalize('NFKD').toLowerCase()
  .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
const version = /(?:\s*[([]|\s+[-–—]\s+)(?:[^)\]]*\b(?:remaster(?:ed)?|live|cover|acoustic|radio edit|remix|version|re-recorded)\b).*/i;
const workTitle = title => fold(String(title ?? '').replace(version, ''));

function recordingKeys(card) {
  const keys = [];
  let spotify;
  try { spotify = cardPayload(card, 'qrsong'); } catch { /* Ignore unvalidated links during import review. */ }
  if (spotify) keys.push(spotify);
  if (card.youtubeId) keys.push('youtube:' + card.youtubeId);
  if (card.qrPayload) keys.push(card.qrPayload);
  if (card.year) keys.push(JSON.stringify([fold(card.title), fold(card.artist), Number(card.year)]));
  return keys;
}

export function recordingDuplicates(cards, existing = []) {
  const seen = new Set(existing.flatMap(recordingKeys));
  return cards.map(card => {
    const keys = recordingKeys(card);
    const duplicate = keys.some(key => seen.has(key));
    if (!duplicate) keys.forEach(key => seen.add(key));
    return duplicate;
  });
}

// Flag plausible covers and versions. Similar titles alone do not establish
// that the songs are related, so only exact recordings are skipped by default.
export function duplicateFlags(cards, existing = [], { earlierOnly = false } = {}) {
  const recordings = new Map();
  const titles = new Map();
  const lookup = (map, key, index) => map.get(key)?.find(item =>
    item.index !== index && (!earlierOnly || item.index < index))?.card;
  const add = (map, key, entry) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(entry);
  };
  [...existing, ...cards].forEach((card, i) => {
    const entry = { card, index: i - existing.length };
    recordingKeys(card).forEach(key => add(recordings, key, entry));
    const title = workTitle(card.title);
    if (title) add(titles, title, entry);
  });
  return cards.map((card, i) => {
    for (const key of recordingKeys(card)) {
      const match = lookup(recordings, key, i);
      if (match) return { type: 'exact', match };
    }
    const match = lookup(titles, workTitle(card.title), i);
    if (!match) return null;
    return { type: fold(match.artist) === fold(card.artist) ? 'version' : 'cover', match };
  });
}

export const duplicateLabel = {
  exact: 'Duplicate recording', version: 'Possible alternate version', cover: 'Same title · possible cover',
};

export function playableMix(decks, mode) {
  const cards = decks.flatMap(deck => deck.cards);
  const parent = cards.map((_, index) => index);
  const owners = new Map();
  function root(index) {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]];
      index = parent[index];
    }
    return index;
  }
  for (const [index, card] of cards.entries()) {
    for (const key of recordingKeys(card)) {
      if (owners.has(key)) parent[root(index)] = root(owners.get(key));
      else owners.set(key, index);
    }
  }
  const included = new Set();
  return cards.filter((card, index) => {
    const recording = root(index);
    if (included.has(recording) || !cardPayload(card, mode)) return false;
    included.add(recording);
    return true;
  });
}
