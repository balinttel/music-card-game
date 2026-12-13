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

export function getCards() {
  try {
    const saved = JSON.parse(localStorage.getItem(deckKey));
    if (Array.isArray(saved)) return saved.map(normalizeCard);
  } catch { /* Restore the starter deck if stored data is unreadable. */ }
  return sampleCards;
}

export function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const cardFields = ['title', 'artist', 'year', 'spotifyUrl', 'qrPayload', 'youtubeId', 'edition'];
const deckKey = 'myster.shared.deck';

export function normalizeCard(source) {
  const card = Object.fromEntries(cardFields.map(field => [field, String(source[field] ?? '').trim()]));
  if (!card.title || !card.artist) throw new Error('Enter a title and artist.');
  if (!/^\d{4}$/.test(card.year) || Number(card.year) < 1000) throw new Error('Enter a four-digit year.');
  if (card.spotifyUrl) {
    const url = new URL(card.spotifyUrl);
    if (url.origin !== 'https://open.spotify.com' || url.username || url.password ||
        !/^\/track\/[A-Za-z0-9]{22}\/?$/.test(url.pathname)) {
      throw new Error('Enter a Spotify track URL.');
    }
    card.spotifyUrl = url.origin + url.pathname.replace(/\/$/, '');
  }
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
  card.year = Number(card.year);
  return card;
}

export function saveCards(cards) {
  localStorage.setItem(deckKey, JSON.stringify(cards.map(normalizeCard)));
}
