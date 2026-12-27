import { deepStrictEqual } from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import Papa from '../assets/vendor/papaparse.js';
import { youtubeVideoId } from '../assets/scan-target.mjs';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Provide the private candidate CSV and a private report path.');
const catalogueUrl = new URL('../decks/myster-base-decks.json', import.meta.url);
const source = await readFile(catalogueUrl, 'utf8');
const catalogue = JSON.parse(source);
const accepted = new Map();
const csv = Papa.parse(await readFile(input, 'utf8'), { header: true, skipEmptyLines: 'greedy' });
if (csv.errors.length) throw new Error('Check the candidate CSV columns and row lengths.');
const cards = new Map();
for (const card of catalogue.decks.flatMap(deck => deck.cards)) {
  if (!card.spotifyUrl) continue;
  if (!cards.has(card.spotifyUrl)) cards.set(card.spotifyUrl, []);
  cards.get(card.spotifyUrl).push(card);
}
const classical = new Set(catalogue.decks.filter(deck => deck.id.startsWith('base-classical-'))
  .flatMap(deck => deck.cards.map(card => card.spotifyUrl)));
const rows = new Map();
const videoOwners = new Map();
function addOwner(id, spotifyUrl) {
  if (!id) return;
  if (!videoOwners.has(id)) videoOwners.set(id, new Set());
  videoOwners.get(id).add(spotifyUrl);
}
for (const [url, copies] of cards) {
  for (const card of copies) addOwner(card.youtubeId, url);
}
for (const row of csv.data) {
  if (rows.has(row.spotify_url)) throw new Error('Duplicate Spotify URL in candidate CSV.');
  rows.set(row.spotify_url, row);
  addOwner(youtubeVideoId(row.youtube_url), row.spotify_url);
}
const fold = value => String(value ?? '').normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
const mainArtist = value => value.split(/\s+(?:feat\.?|featuring|&|and)\s+|,|;/i)[0];
const version = /\b(?:cover|live|remix|karaoke|nightcore|sped up|slowed|re-recorded|acoustic|radio edit)\b/i;
const report = [];
const counts = {};
for (const [url, copies] of cards) {
  const row = rows.get(url);
  const id = row && youtubeVideoId(row.youtube_url);
  const card = copies[0];
  const title = fold(card.title.replace(/\s*\((?:feat\.? |featuring ).*?\)$/i, ''));
  const artist = mainArtist(card.artist).trim();
  const names = [fold(artist), fold(artist.split(/\s+/).reverse().join(''))];
  const supplied = row && fold(row.video_title + ' ' + row.channel);
  // Classical cards credit the composer. Channels commonly credit the performer.
  // Require the work title plus a performer or recording match from the supplied data.
  const recordingMatch = classical.has(url) && row && title.length >= 12 &&
    (/\b(?:exact|matching)\b/i.test(row.notes) ||
      (card.edition && fold(row.channel + ' ' + row.notes).includes(fold(card.edition))));
  const artistMatch = names.some(name => name && supplied?.includes(name));
  let status = 'absent';
  if (copies.some(copy => copy.youtubeId)) status = 'preserved';
  else if (row?.status === 'missing') status = 'missing';
  else if (row) {
    if (!id || row.status !== 'matched') status = 'review';
    else if (videoOwners.get(id)?.size > 1) status = 'duplicate video';
    else if (!artist || !title || (!artistMatch && !recordingMatch) || !fold(row.video_title).includes(title) ||
       (version.test(row.video_title) && !version.test(card.title))) status = 'metadata conflict';
    else {
      accepted.set(url, id);
      status = 'compatible supplied metadata';
    }
  }
  counts[status] = (counts[status] ?? 0) + 1;
  report.push({ spotifyUrl: url, status, candidateId: id || null });
}
await writeFile(output, JSON.stringify({ counts, report }, null, 2) + '\n');
console.log(counts);

if (process.argv[4] === '--apply') {
  // Retain hand-formatted cards and all established mappings.
  const updated = source.replace(/"spotifyUrl": "([^"]+)"/g, (field, url) =>
    accepted.has(url) ? field + ', "youtubeId": "' + accepted.get(url) + '"' : field);
  const expected = catalogue.decks.flatMap(deck => deck.cards);
  for (const card of expected) {
    if (accepted.has(card.spotifyUrl)) card.youtubeId = accepted.get(card.spotifyUrl);
  }
  deepStrictEqual(JSON.parse(updated), catalogue);
  await writeFile(catalogueUrl, updated);
}
