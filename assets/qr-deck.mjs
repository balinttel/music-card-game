import qrcode from './vendor/qrcode.mjs';
import { activeDeck, cardPayload, setupDeckPicker, shuffled } from './cards.mjs';

const element = id => document.getElementById(id);
const mode = element('deck-mode');
let cards;
let storageKey;
let signature;
let initialOrder;
let round;

const newRound = order => ({ signature, order, index: 0, revealed: false });

function loadRound() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.signature === signature && Array.isArray(saved.order) &&
        saved.order.length === cards.length && new Set(saved.order).size === cards.length &&
        saved.order.every(index => initialOrder.includes(index)) &&
        Number.isInteger(saved.index) && saved.index >= 0 && saved.index <= cards.length &&
        typeof saved.revealed === 'boolean') return saved;
  } catch { /* Start a fresh round if storage is unavailable or invalid. */ }
  return newRound(initialOrder);
}

function setupDeck() {
  const youtube = mode.value === 'youtube';
  const deck = activeDeck();
  cards = deck.cards.filter(card => cardPayload(card, mode.value));
  storageKey = youtube ? 'myster.qr.progress.youtube' : 'myster.qr.progress';
  if (deck.id !== 'default') storageKey += '.' + deck.id;
  signature = JSON.stringify(cards);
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
  element('empty').textContent = cards.length ? 'Deck complete.' : mode.value === 'youtube'
    ? 'Add a card with a YouTube video ID.'
    : 'Add a Spotify track link or a supported QRSong card code.';
  element('next').disabled = !card;
  element('reveal').disabled = !card;
  element('shuffle').disabled = !cards.length;
  element('reveal').textContent = round.revealed ? 'Show QR again' : 'Reveal';
  element('qr').replaceChildren();
  for (const id of ['song', 'artist', 'year']) element(id).textContent = '';
  if (!card) return;
  if (round.revealed) {
    element('song').textContent = card.title;
    element('artist').textContent = card.artist;
    element('year').textContent = card.year;
    return;
  }
  const qr = qrcode(0, 'M');
  qr.addData(cardPayload(card, mode.value));
  qr.make();
  element('qr').innerHTML = qr.createSvgTag({ scalable: true,
    alt: mode.value === 'youtube' ? 'Scan this music card with Myster' : 'Scan this music card with QRSong' });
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
  round = newRound(shuffled(initialOrder));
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
setupDeckPicker(element('active-deck'), setupDeck);
setupDeck();
