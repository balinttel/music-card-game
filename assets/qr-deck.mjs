import qrcode from './vendor/qrcode.mjs';
import { getCards, shuffled } from './cards.mjs';

const element = id => document.getElementById(id);
const cards = getCards().filter(card => card.qrPayload || card.spotifyUrl);
const payload = card => card.qrPayload || card.spotifyUrl;
const storageKey = 'myster.qr.progress';
const signature = JSON.stringify(cards);
const newRound = order => ({ signature, order, index: 0, revealed: false });
const initialOrder = cards.map((_, index) => index);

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

let round = loadRound();

function render() {
  try { localStorage.setItem(storageKey, JSON.stringify(round)); } catch {}
  const card = cards[round.order[round.index]];
  element('progress').textContent = card ? `Card ${round.index + 1} of ${cards.length}` : '';
  element('qr').hidden = !card || round.revealed;
  element('answer').hidden = !card || !round.revealed;
  element('empty').hidden = Boolean(card);
  element('empty').textContent = cards.length ? 'Deck complete.' : 'Add a card with a QR payload or Spotify track link.';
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
    alt: card.qrPayload ? 'Scan this music card with QRSong' : 'Spotify track QR' });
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
render();
