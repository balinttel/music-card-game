import { bingoCreditLabel, bingoCredits } from './bingo.mjs';
import { cardPayload, getLibrary, shuffled } from './cards.mjs';
import { songQR } from './music-link.mjs';
import { loadBaseDecks, mixId, onlyPersonalDecks, setupGameDeckPicker } from './deck-picker.mjs';
import { setupDeckGrid } from './deck-grid.mjs';
import { playableMix } from './deck-mix.mjs';

const element = id => document.getElementById(id);
const mode = element('deck-mode');
const controls = document.querySelectorAll('.play-deck button, .play-deck select, .play-deck input');
controls.forEach(control => { control.disabled = true; });
let cards;
let storageKey;
let signature;
let initialOrder;
let round;

const bingo = element('bingo-ready');
const newRound = order => ({ signature, order, index: 0, revealed: false, shuffled: true });

function loadRound() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.signature === signature && Array.isArray(saved.order) &&
        saved.order.length === cards.length && new Set(saved.order).size === cards.length &&
        saved.order.every(index => initialOrder.includes(index)) &&
        Number.isInteger(saved.index) && saved.index >= 0 && saved.index <= cards.length &&
        typeof saved.revealed === 'boolean' && (saved.shuffled || saved.index > 0 || saved.revealed)) return saved;
  } catch { /* Start a fresh round if storage is unavailable or invalid. */ }
  return newRound(shuffled(initialOrder));
}

function setupDeck() {
  const decks = picker.read();
  const spotifyOnly = decks[0]?.id.startsWith('base-') && !decks.some(d => d.cards.some(card => card.youtubeId));
  mode.disabled = spotifyOnly;
  if (spotifyOnly) mode.value = 'qrsong';
  const youtube = mode.value === 'youtube';
  element('qr-scanner-name').textContent = youtube ? 'Scan in Myster' : 'Scan in QRSong';
  cards = playableMix(decks, mode.value);
  if (bingo.checked) cards = cards.filter(card => bingoCredits(card).type);
  const id = mixId(decks);
  storageKey = youtube ? 'myster.qr.progress.youtube' : 'myster.qr.progress';
  if (id !== 'default') storageKey += '.' + id;
  if (bingo.checked) storageKey += '.bingo';
  // Credits do not change playable cards or the order of a saved round.
  signature = JSON.stringify(cards.map(({ artistType, featuredArtists, ...card }) => card));
  initialOrder = cards.map((_, index) => index);
  round = loadRound();
  element('scan-instructions').textContent = youtube
    ? 'On a second device, choose Scan a card. Scan this code, then turn that phone face down.'
    : 'On a second device, select Spotify in QRSong and scan this card.';
  render();
}

function render() {
  try { localStorage.setItem(storageKey, JSON.stringify(round)); } catch {}
  const card = cards[round.order[round.index]];
  element('progress').textContent = card ? `Card ${round.index + 1} of ${cards.length}` : '';
  element('qr').hidden = !card || round.revealed;
  element('answer').hidden = !card || !round.revealed;
  element('empty').hidden = Boolean(card);
  element('empty').textContent = cards.length ? 'Deck complete.' : bingo.checked
    ? 'Choose a deck with classified artists and compatible playback links.' : mode.value === 'youtube'
    ? 'Add a card with a YouTube video ID.'
    : 'Add a Spotify track link or a supported QRSong card code.';
  element('next').disabled = !card;
  element('reveal').disabled = !card;
  element('shuffle').disabled = !cards.length;
  element('reveal').textContent = round.revealed ? 'Show QR again' : 'Reveal';
  element('qr').replaceChildren();
  for (const id of ['song', 'artist', 'year', 'bingo-credit']) element(id).textContent = '';
  if (!card) return;
  if (round.revealed) {
    element('song').textContent = card.title;
    element('artist').textContent = card.artist;
    element('bingo-credit').textContent = bingoCreditLabel(card);
    element('year').textContent = card.year;
    return;
  }
  const description = mode.value === 'youtube' ? 'Scan this music card with Myster' : 'Scan this music card with QRSong';
  element('qr').append(songQR(cardPayload(card, mode.value), description, 'code-image'));
}

element('reveal').addEventListener('click', () => {
  round.revealed = !round.revealed;
  render();
});
element('next').addEventListener('click', () => {
  round.index++;
  round.revealed = false;
  render();
});
element('shuffle').addEventListener('click', () => {
  round = newRound(shuffled(initialOrder, round.order[0]));
  render();
});
const modeFromLink = new URL(location.href).searchParams.get('mode');
try {
  if (localStorage.getItem('myster.qr.mode') === 'qrsong') mode.value = 'qrsong';
} catch {}
if (modeFromLink === 'qrsong' || modeFromLink === 'youtube') mode.value = modeFromLink;
mode.addEventListener('change', () => {
  try { localStorage.setItem('myster.qr.mode', mode.value); } catch {}
  setupDeck();
});
bingo.checked = new URL(location.href).searchParams.get('bingo') === '1';
bingo.addEventListener('change', () => {
  const url = new URL(location.href);
  if (bingo.checked) url.searchParams.set('bingo', '1');
  else url.searchParams.delete('bingo');
  history.replaceState(history.state, '', url);
  setupDeck();
});
let catalog = [];
try { catalog = await loadBaseDecks(); }
catch { element('base-error').hidden = false; }
controls.forEach(control => { control.disabled = false; });
const deckSelect = element('active-deck');
const mixChoices = element('mix-decks');
const picker = setupGameDeckPicker(deckSelect, mixChoices, setupDeck, catalog);
setupDeckGrid(element('choose-deck-grid'), picker, () => ({
  basic: catalog, personal: onlyPersonalDecks(getLibrary()),
}));
setupDeck();
