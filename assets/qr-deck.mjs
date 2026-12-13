import qrcode from './vendor/qrcode.mjs';
import { getCards, shuffled } from './cards.mjs';

const element = id => document.getElementById(id);
const mode = element('deck-mode');
let cards;
let storageKey;
let signature;
let initialOrder;
let round;

function payload(card) {
  return mode.value === 'youtube'
    ? 'https://www.youtube.com/watch?v=' + card.youtubeId
    : card.qrPayload || card.spotifyUrl;
}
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
  cards = getCards().filter(card => youtube ? card.youtubeId : card.qrPayload || card.spotifyUrl);
  storageKey = youtube ? 'myster.qr.progress.youtube' : 'myster.qr.progress';
  signature = JSON.stringify(cards);
  initialOrder = cards.map((_, index) => index);
  round = loadRound();
  element('scan-instructions').textContent = youtube
    ? 'Open Scan QR on a second device and scan this card to start the countdown.'
    : 'Open QRSong on a second device and scan this card.';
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
    : 'Add a card with a QR payload or Spotify track link.';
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
  qr.addData(payload(card));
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
try {
  if (localStorage.getItem('myster.qr.mode') === 'qrsong') mode.value = 'qrsong';
} catch {}
mode.addEventListener('change', () => {
  try { localStorage.setItem('myster.qr.mode', mode.value); } catch {}
  setupDeck();
});
setupDeck();
