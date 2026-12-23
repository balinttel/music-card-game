import { readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import Papa from '../assets/vendor/papaparse.js';

const statusField = 'YouTube API status';
const resultField = 'YouTube API candidates';
const videoId = /^[A-Za-z0-9_-]{11}$/;
const apiKey = process.env.MYSTER_YOUTUBE_API_KEY;

function normalize(value) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function relevance(row, item) {
  const { title, channelTitle } = item.snippet;
  const text = normalize(title);
  const song = normalize(row.Track);
  const artist = normalize(row['Artist or composer']);
  const terms = song.split(' ').filter(word => word.length > 2);
  const coverage = terms.filter(word => text.split(' ').includes(word)).length / Math.max(1, terms.length);
  const sameArtist = normalize(title + ' ' + channelTitle).includes(artist);
  if (!(song && text.includes(song)) && (coverage < .5 || !sameArtist)) return -1;
  const officialAudio = /\bofficial audio\b/i.test(title) || / - Topic$/.test(channelTitle);
  const version = /\b(remix|karaoke|rerecorded|re-recorded|live|cover|sped up|slowed)\b/i;
  const alternateVersion = version.test(title) && !version.test(row.Track);
  return (sameArtist ? 4 : 0) + (text.includes(song) ? 3 : coverage) + (officialAudio ? 2 : 0) -
    (alternateVersion ? 4 : 0);
}

async function search(query) {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet', type: 'video', videoEmbeddable: 'true', videoSyndicated: 'true',
    maxResults: '15', q: query,
  });
  const response = await fetch(url, {
    headers: { 'X-Goog-Api-Key': apiKey },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const reason = error.error?.errors?.[0]?.reason || error.error?.status;
    throw Error('YouTube API HTTP ' + response.status + (reason ? ' (' + reason + ')' : ''));
  }
  const data = await response.json();
  if (!Array.isArray(data.items)) throw Error('YouTube returned an unexpected response.');
  return data.items.filter(item => videoId.test(item.id?.videoId || '') &&
    typeof item.snippet?.title === 'string' && typeof item.snippet?.channelTitle === 'string');
}

async function run(input, output, limit) {
  const source = await readFile(output, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return readFile(input, 'utf8');
  });
  const { data: rows, errors, meta } = Papa.parse(source.replace(/^\uFEFF/, ''), {
    header: true, skipEmptyLines: 'greedy',
  });
  const required = ['Track', 'Artist or composer', 'Spotify', 'Selected YouTube', 'Review status'];
  if (errors.length || !rows.length || !required.every(name => meta.fields.includes(name))) {
    throw Error('Expected a Myster YouTube review CSV with the original column names.');
  }
  const fields = [...new Set([...meta.fields, statusField, resultField])];
  const pending = rows.filter(row => !row['Selected YouTube'] &&
    (!row[statusField] || row[statusField] === 'Fallback search pending'));
  // First spend quota on tracks with no prior lead. Retry alternate search
  // wording after every fresh row has had one request.
  pending.sort((a, b) => priority(a) - priority(b));

  let calls = 0;
  for (const row of pending) {
    if (calls >= limit) break;
    const fallback = row[statusField] === 'Fallback search pending';
    const composer = row['Artist or composer'];
    const query = fallback
      ? [row.Track, composer.split(/\s+(?:feat\.|ft\.|&|and)\s+/i)[0]].join(' ')
      : [composer, row.Track, row.Edition && row.Edition.includes(' · ') && row.Track.includes(':') &&
          row.Edition.split(' · ')[0]].filter(Boolean).join(' ');
    const matches = (await search(query)).map(item => ({ item, score: relevance(row, item) }))
      .filter(candidate => candidate.score >= 0)
      .sort((a, b) => b.score - a.score).slice(0, 5);
    calls++;
    row[statusField] = matches.length ? 'Candidates found; recording and intro unreviewed'
      : fallback ? 'No plausible candidate returned' : 'Fallback search pending';
    row[resultField] = matches.map(({ item }) =>
      'https://www.youtube.com/watch?v=' + item.id.videoId + ' | ' +
      item.snippet.title + ' | ' + item.snippet.channelTitle).join('\n');
    await writeFile(output + '.tmp', '\uFEFF' + Papa.unparse({ fields, data: rows }));
    await rename(output + '.tmp', output);
    console.log(calls + '/' + limit, row.Track, row[statusField]);
  }
  console.log('Search requests completed:', calls);
  console.log('Rows with API candidates:', rows.filter(row => row[resultField]).length);
  console.log('Rows still queued:', pending.filter(row => !row[statusField] ||
    row[statusField] === 'Fallback search pending').length);
}

function priority(row) {
  if (row[statusField]) return 2;
  return row['Review status'] === 'No exact match' ? 0 : 1;
}

try {
  const [input, output, limitText = '100'] = process.argv.slice(2);
  const limit = Number(limitText);
  if (!input || !output || resolve(input) === resolve(output) ||
      !Number.isInteger(limit) || limit < 1) {
    throw Error('Usage: node scripts/find-youtube-candidates.mjs INPUT.csv OUTPUT.csv [request-limit]');
  }
  if (!apiKey) throw Error('Set MYSTER_YOUTUBE_API_KEY to a YouTube Data API v3 key before running.');
  await run(input, output, limit);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
