import { sharedLibrary, readSharedLibrary, selectionKey } from './shared-library.mjs';
import { artistTypes } from './bingo.mjs';
import { isLocked } from './library-lock.mjs';

// Sample payloads come from the public QRSong example PDF. Use the center
// column so the answer still lines up when the reverse is mirrored.
export const sampleCards = [
  { title: 'Let It Be', artist: 'The Yesteryears', year: 1970,
    qrPayload: 'https://api.qrsong.io/qr2/19005/1771', edition: 'QRSong samples' },
  { title: 'Another Brick In The Wall, Part 2 (Cover Version)', artist: 'Various Artists', year: 2002,
    qrPayload: 'https://api.qrsong.io/qr2/26104/1771', edition: 'QRSong samples' },
  { title: 'Never Gonna Give You Up', artist: 'Rick Astley', year: 1987,
    spotifyUrl: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT', youtubeId: 'dQw4w9WgXcQ', edition: 'Myster starter' },
  { title: 'Take On Me', artist: 'a-ha', year: 1985,
    youtubeId: 'djV11Xbc914', edition: 'Myster starter' },
  { title: 'Bohemian Rhapsody', artist: 'Queen', year: 1975,
    youtubeId: 'fJ9rUzIMcZQ', edition: 'Myster starter' },
];

const libraryKey = 'myster.deck.library';
const legacyKey = 'myster.shared.deck';

export function getLibrary() {
  if (!sharedLibrary) return getDeviceLibrary();
  const library = normalizeLibrary(readSharedLibrary() ?? { active: 'default', decks: [{ id: 'default', name: 'My deck', cards: sampleCards }] });
  try {
    const preferred = localStorage.getItem(selectionKey);
    if (library.decks.some(deck => deck.id === preferred && !library.hiddenBasics?.includes(deck.id))) library.active = preferred;
  } catch { /* Keep the shared selection if storage is unavailable. */ }
  return library;
}

export function getDeviceLibrary() {
  let legacy = sampleCards;
  try {
    const saved = JSON.parse(localStorage.getItem(libraryKey));
    if (saved) return normalizeLibrary(saved);
  } catch { /* Try the legacy deck if the library cannot be read. */ }
  try {
    const old = JSON.parse(localStorage.getItem(legacyKey));
    if (Array.isArray(old)) legacy = old.map(normalizeCard);
  } catch { /* Recover with the available starter cards. */ }
  return { active: 'default', decks: [{ id: 'default', name: 'My deck', cards: legacy }] };
}

export function normalizeLibrary(source) {
  if (!Array.isArray(source?.decks) || !source.decks.length) throw new Error('The deck library is empty or invalid.');
  const ids = new Set();
  const decks = source.decks.map(deck => {
    const name = typeof deck?.name === 'string' ? deck.name.trim() : '';
    if (!name || name.length > 80 || typeof deck.id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(deck.id) || ids.has(deck.id) || !Array.isArray(deck.cards)) {
      throw new Error('A deck has an invalid name, ID or card list.');
    }
    ids.add(deck.id);
    return { id: deck.id, name, cards: deck.cards.map(normalizeCard) };
  });
  if (!ids.has(source.active)) throw new Error('Select an existing deck.');
  const cleanIds = values => Array.isArray(values) ? [...new Set(values.filter(id => typeof id === 'string' && /^base-[a-z0-9-]+$/.test(id)))].slice(0, 100) : [];
  const order = cleanIds(source.basicOrder);
  const hidden = cleanIds(source.hiddenBasics);
  return { active: source.active, decks, ...(order.length ? { basicOrder: order } : {}), ...(hidden.length ? { hiddenBasics: hidden } : {}) };
}

export function saveLibrary(library) {
  const normalized = normalizeLibrary(library);
  // Guests can switch the active deck, but every content change needs edit access.
  const previous = normalizeLibrary(getLibrary());
  const content = ({ active, ...saved }) => saved;
  if (isLocked() && JSON.stringify(content(normalized)) !== JSON.stringify(content(previous))) {
    throw new Error('Unlock the library to make changes.');
  }
  if (sharedLibrary) {
    if (JSON.stringify(content(normalized)) !== JSON.stringify(content(previous))) {
      throw new Error('Save changes through the shared library editor.');
    }
    localStorage.setItem(selectionKey, normalized.active);
  } else localStorage.setItem(libraryKey, JSON.stringify(normalized));
}

export function activeDeck(library = getLibrary()) {
  return library.decks.find(deck => deck.id === library.active);
}

export function getCards() {
  return activeDeck().cards;
}

export function setupDeckPicker(select, onChange = () => location.reload(), temporaryIds = []) {
  const library = getLibrary();
  select.replaceChildren(...library.decks.map(deck => new Option(deck.name, deck.id)));
  select.value = library.active;
  select.addEventListener('change', () => {
    if (temporaryIds.includes(select.value)) return;
    const latest = getLibrary();
    if (!latest.decks.some(deck => deck.id === select.value)) return location.reload();
    try {
      saveLibrary({ ...latest, active: select.value });
    } catch {
      select.value = latest.active;
      select.setCustomValidity('Browser storage is unavailable. The deck could not be selected.');
      select.reportValidity();
      select.setCustomValidity('');
      return;
    }
    onChange();
  });
}

function spotifyTrackUrl(value) {
  const url = new URL(value);
  if (url.origin !== 'https://open.spotify.com' || url.username || url.password ||
      !/^\/track\/[A-Za-z0-9]{22}\/?$/.test(url.pathname)) {
    throw new Error('Enter a Spotify track URL.');
  }
  return url.origin + url.pathname.replace(/\/$/, '');
}

export function cardPayload(card, mode) {
  if (mode === 'youtube') return card.youtubeId && 'https://www.youtube.com/watch?v=' + card.youtubeId;
  if (card.spotifyUrl) return spotifyTrackUrl(card.spotifyUrl);
  if (!card.qrPayload) return '';
  // Provider card IDs are handled by the QRSong app with Spotify selected.
  if (/^https:\/\/api\.qrsong\.io\/qr2\/\d+\/\d+$/.test(card.qrPayload)) return card.qrPayload;
  try {
    return spotifyTrackUrl(card.qrPayload);
  } catch {
    return '';
  }
}

export function shuffled(items, previousFirst) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (result.length > 1 && result[0] === previousFirst) {
    const next = 1 + Math.floor(Math.random() * (result.length - 1));
    [result[0], result[next]] = [result[next], result[0]];
  }
  return result;
}

export const cardFields = ['title', 'artist', 'year', 'spotifyUrl', 'qrPayload', 'youtubeId', 'edition', 'youtubeIntro', 'artistType', 'featuredArtists'];

export function normalizeCard(source) {
  const card = Object.fromEntries(cardFields.map(field => [field, String(source[field] ?? '').trim()]));
  if (card.artistType && !Object.hasOwn(artistTypes, card.artistType)) throw new Error('Choose a valid artist type.');
  if (card.featuredArtists.length > 200) throw new Error('Use up to 200 characters for featured artists.');
  if (!card.artistType) delete card.artistType;
  if (!card.featuredArtists) delete card.featuredArtists;
  if (!card.title || !card.artist) throw new Error('Enter a title and artist.');
  if (card.title.length > 200 || card.artist.length > 200 || card.edition.length > 100) {
    throw new Error('Use up to 200 characters for title and artist and 100 for edition.');
  }
  if (!/^\d{4}$/.test(card.year) || Number(card.year) < 1000) throw new Error('Enter a four-digit year.');
  if (card.spotifyUrl) card.spotifyUrl = spotifyTrackUrl(card.spotifyUrl);
  if (card.qrPayload) {
    let url;
    try { url = new URL(card.qrPayload); } catch { throw new Error('Enter an HTTPS music card URL.'); }
    if (url.protocol !== 'https:' || url.username || url.password ||
        !/^[\x21-\x7e]{1,500}$/.test(card.qrPayload)) {
      throw new Error('Enter an HTTPS music card URL of at most 500 ASCII characters.');
    }
  }
  if (card.youtubeId && !/^[A-Za-z0-9_-]{11}$/.test(card.youtubeId)) {
    throw new Error('Enter an 11-character YouTube video ID.');
  }
  if (!card.spotifyUrl && !card.qrPayload && !card.youtubeId) {
    throw new Error('Add at least one playback source.');
  }
  if (!card.youtubeId || !['clean', 'video-intro'].includes(card.youtubeIntro)) delete card.youtubeIntro;
  card.year = Number(card.year);
  return card;
}
