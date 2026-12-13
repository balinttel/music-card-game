// Sample payloads come from the public QRSong example PDF. Use the center
// column so the answer still lines up when the reverse is mirrored.
export const sampleCards = [
  { title: 'Let It Be', artist: 'The Yesteryears', year: 1970,
    qrPayload: 'https://api.qrsong.io/qr2/19005/1771', edition: 'QRSong samples' },
  { title: 'Another Brick In The Wall, Part 2 (Cover Version)', artist: 'Various Artists', year: 2002,
    qrPayload: 'https://api.qrsong.io/qr2/26104/1771', edition: 'QRSong samples' },
  { title: 'Never Gonna Give You Up', artist: 'Rick Astley', year: 1987,
    spotifyUrl: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT', youtubeId: 'dQw4w9WgXcQ', edition: 'Myster starter' },
];

export function getCards() {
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
