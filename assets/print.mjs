import { getCards } from './cards.mjs';
import qrcode from './vendor/qrcode.mjs';

const cards = getCards().filter(card => card.qrPayload || card.spotifyUrl);
const sheets = document.getElementById('sheets');
const printButton = document.getElementById('print');
const columns = 3;
const perSheet = columns * 4;

function createCard(card, reverse) {
  const tile = document.createElement('div');
  tile.className = 'print-card';
  if (!card) return tile;
  if (reverse) {
    const answer = document.createElement('div');
    const year = document.createElement('strong');
    year.textContent = card.year;
    answer.append(year, card.title, document.createElement('br'), card.artist);
    tile.append(answer);
  } else {
    const qr = qrcode(0, 'M');
    qr.addData(card.qrPayload || card.spotifyUrl);
    qr.make();
    tile.innerHTML = qr.createSvgTag({ scalable: true, alt: 'Music card QR' });
  }
  return tile;
}

for (let offset = 0; offset < cards.length; offset += perSheet) {
  for (const reverse of [false, true]) {
    const sheet = document.createElement('section');
    sheet.className = 'sheet';
    sheet.setAttribute('aria-label', reverse ? 'Answer side' : 'QR side');
    for (let index = 0; index < perSheet; index++) {
      const row = Math.floor(index / columns) * columns;
      const column = index % columns;
      const slot = reverse ? row + columns - 1 - column : index;
      sheet.append(createCard(cards[offset + slot], reverse));
    }
    sheets.append(sheet);
  }
}

printButton.disabled = cards.length === 0;
document.getElementById('print-empty').hidden = cards.length !== 0;
printButton.addEventListener('click', () => window.print());
