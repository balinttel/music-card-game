import { normalizeCard } from './cards.mjs';
import { resolveScan } from './scan-target.mjs';

export function cleanSources(source) {
  const card = { ...source };
  const spotify = String(card.spotifyUrl || '').trim();
  const match = /^(?:spotify:track:|https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/)([A-Za-z0-9]{22})\/?(?:[?#].*)?$/.exec(spotify);
  if (match) card.spotifyUrl = 'https://open.spotify.com/track/' + match[1];
  const video = String(card.youtubeId || '').trim();
  if (video.startsWith('https://')) card.youtubeId = resolveScan(video, []).videoId || video;
  return card;
}

function keys(card) {
  const name = [card.title, card.artist, card.year].map(value => String(value).trim().toLocaleLowerCase());
  const result = [JSON.stringify(name)];
  for (const field of ['spotifyUrl', 'youtubeId', 'qrPayload']) {
    if (card[field]) result.push(field + ':' + card[field]);
  }
  return result;
}

export function duplicates(cards, existing = []) {
  const seen = new Set(existing.flatMap(keys));
  return cards.map(card => {
    const ids = keys(card);
    const repeat = ids.some(id => seen.has(id));
    if (!repeat) for (const id of ids) seen.add(id);
    return repeat;
  });
}

function csvTrack(row) {
  const values = {};
  for (const [key, value] of Object.entries(row)) {
    const column = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (column && Object.hasOwn(values, column)) throw new Error('Remove duplicate column headings.');
    values[column] = value.trim();
  }
  const date = values.year || values.originalyear || values.releasedate || values.albumreleasedate || '';
  return {
    title: values.title || values.trackname || values.track || values.song || values.name,
    artist: values.artist || values.artists || values.artistnames || values.artistname || values.trackartist,
    year: /^(\d{4})(?:$|[-/])/.exec(date)?.[1] || '',
    spotifyUrl: values.spotifyurl || values.spotifytrackurl || values.trackuri || values.spotifyuri ||
      values.spotifytrackuri || values.trackurl || (values.trackid && 'spotify:track:' + values.trackid),
    youtubeId: values.youtubeid || values.youtubeurl || values.videoid,
    qrPayload: values.qrpayload,
    edition: values.edition,
  };
}

export function parsePlaylists(text, name, parser) {
  const input = text.trim();
  if (input.length > 10_000_000) throw new Error('Choose a playlist smaller than 10 MB.');
  if (!input) throw new Error('Choose a playlist with at least one track.');
  if (/^https?:\/\//i.test(input)) throw new Error('Use an exported playlist file or paste rows with column headings.');
  if (input.startsWith('{') || input.startsWith('[')) {
    const data = JSON.parse(input);
    const playlists = Array.isArray(data) ? data : data.playlists;
    if (!Array.isArray(playlists) || !playlists.length) throw new Error('Choose a Spotify playlist export. Use Library backup for Myster backups.');
    return playlists.map(list => {
      if (!Array.isArray(list?.items)) throw new Error('This playlist is missing its items.');
      const rows = list.items.map(item => {
        const track = item?.track;
        return {
          title: track?.trackName, artist: track?.artistName, spotifyUrl: track?.trackUri,
          year: String(track?.releaseDate || '').slice(0, 4),
        };
      });
      return { name: String(list.name || name), rows };
    });
  }
  const { data, errors, meta } = parser.parse(input, { header: true, skipEmptyLines: 'greedy' });
  if (errors.length || meta.renamedHeaders || !data.length) {
    throw new Error('Check the column headings, delimiters and row lengths in the playlist.');
  }
  const rows = data.map(csvTrack);
  if (!rows.some(row => row.title && row.artist)) throw new Error('Include a title and artist column. Download the starter list for an example.');
  return [{ name, rows }];
}

export function reviewTracks(rows, known) {
  const years = new Map();
  for (const card of known) {
    for (const key of [card.spotifyUrl, card.youtubeId].filter(Boolean)) {
      if (!years.has(key)) years.set(key, card.year);
      else if (years.get(key) !== card.year) years.set(key, null);
    }
  }
  return rows.map(source => {
    const card = cleanSources(source);
    const year = years.get(card.spotifyUrl) || years.get(card.youtubeId);
    const matched = !card.year && Boolean(year);
    if (matched) card.year = year;
    try {
      // Validate everything else while leaving an unknown year for the review screen.
      const normalized = normalizeCard({ ...card, year: card.year || 1000 });
      if (!card.year) normalized.year = '';
      return { card: normalized, matched };
    } catch (error) {
      return { card, error: error.message };
    }
  });
}
