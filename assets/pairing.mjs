import { isYouTubeId } from './scan-target.mjs';

const simplified = value => value.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const identity = card => JSON.stringify([simplified(card.artist), simplified(card.title), card.year]);
const version = /\b(live|cover|karaoke|remix|remaster(?:ed)?|acoustic|instrumental|sped up|slowed|edit|version)\b/i;

function remember(map, key, id) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(id);
}

export function localPairs(cards, known) {
  const byTrack = new Map();
  const byName = new Map();
  for (const card of known) {
    if (!isYouTubeId(card.youtubeId)) continue;
    if (card.spotifyUrl) remember(byTrack, card.spotifyUrl, card.youtubeId);
    remember(byName, identity(card), card.youtubeId);
  }
  const rows = [];
  cards.forEach((card, index) => {
    if (!card.spotifyUrl || card.youtubeId) return;
    const exact = byTrack.get(card.spotifyUrl);
    const choices = [...(exact || byName.get(identity(card)) || [])];
    rows.push({
      index, card, track: card.spotifyUrl.split('/').pop(), choices,
      selected: exact && choices.length === 1 ? choices[0] : '',
      source: exact ? 'Saved Spotify ID' : choices.length ? 'Same title, artist and year' : '',
    });
  });
  return rows;
}

// Bound VALUES lists and run one request at a time. Never insert raw playlist text into SPARQL.
async function query(sparql, signal) {
  const url = new URL('https://query.wikidata.org/sparql');
  url.searchParams.set('format', 'json');
  url.searchParams.set('query', sparql);
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
    referrerPolicy: 'no-referrer', credentials: 'omit', redirect: 'error',
    headers: { 'Api-User-Agent': 'Myster (https://github.com/balinttel/music-card-game)' },
  });
  if (response.status === 429) throw new Error('Wikidata is busy. Save completed matches and try later.');
  if (!response.ok) throw new Error('Wikidata is unavailable. Save completed matches and try later.');
  const data = await response.json();
  if (!Array.isArray(data?.results?.bindings)) throw new Error('Unexpected Wikidata response. Try again later.');
  return data.results.bindings;
}

function accept(row, ids, source, exact) {
  row.choices = [...new Set(ids.filter(isYouTubeId))];
  if (!row.choices.length) return;
  row.source = source;
  if (exact && row.choices.length === 1 && !version.test(row.card.title)) row.selected = row.choices[0];
}

async function matchBatch(rows, signal) {
  const tracks = [...new Set(rows.map(row => row.track))];
  if (!tracks.every(id => /^[a-zA-Z0-9]{22}$/.test(id))) throw new Error('Invalid Spotify track.');
  // P2207 identifies a Spotify recording. Link it to a video of the same work
  // (P2550) with the same performer (P175), or a video on the recording itself.
  const links = await query(`SELECT DISTINCT ?track ?video WHERE {
    VALUES ?track { ${tracks.map(id => JSON.stringify(id)).join(' ')} }
    ?recording wdt:P2207 ?track ; wdt:P175 ?artist ; wdt:P2550? ?work .
    ?clip wdt:P2550? ?work ; wdt:P175 ?artist ; wdt:P1651 ?video .
  }`, signal);
  for (const row of rows) {
    accept(row, links.filter(link => link.track.value === row.track).map(link => link.video.value), 'Wikidata · Spotify ID', true);
  }
  const missing = rows.filter(row => !row.choices.length);
  if (!missing.length) return;
  const titles = [...new Set(missing.flatMap(({ card }) =>
    [card.title, card.title.replace(/[’‘]/g, "'"), card.title.replace(/'/g, '’')]))];
  const names = titles.flatMap(title => ['en', 'hu'].map(lang => JSON.stringify(title) + '@' + lang));
  const videos = await query(`SELECT DISTINCT ?title ?artist ?video WHERE {
    VALUES ?title { ${names.join(' ')} }
    ?clip rdfs:label ?title ; wdt:P175 ?who ; wdt:P1651 ?video .
    ?who rdfs:label ?artist . FILTER (lang(?artist) IN ("en", "hu"))
  }`, signal);
  for (const row of missing) {
    const candidates = videos.filter(item => simplified(item.title.value) === simplified(row.card.title)
      && simplified(item.artist.value) === simplified(row.card.artist));
    accept(row, candidates.map(item => item.video.value), 'Wikidata · title and artist', false);
  }
}

export async function findPairs(rows, signal, progress) {
  const pending = rows.filter(row => !row.choices.length && !row.selected && !row.checked);
  let done = 0;
  while (done < pending.length) {
    signal.throwIfAborted();
    const batch = pending.slice(done, done + 15);
    // Keep long Unicode title queries within a typical GET request's URL limit.
    while (batch.length > 1 && batch.reduce((n, row) => n + encodeURIComponent(row.card.title).length, 0) > 1100) batch.pop();
    await matchBatch(batch, signal);
    for (const row of batch) row.checked = true;
    done += batch.length;
    progress(done, pending.length);
  }
}
