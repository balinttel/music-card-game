import { getCards, cardPayload, setupDeckPicker } from './cards.mjs';
import qrcode from './vendor/qrcode.mjs';

const mode = document.getElementById('print-mode');
const selection = document.getElementById('print-selection');
let cards = [];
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
    qr.addData(cardPayload(card, mode.value));
    qr.make();
    tile.innerHTML = qr.createSvgTag({ scalable: true, alt: 'Music card QR' });
  }
  return tile;
}

function renderSheets() {
  const chosen = Array.from(selection.querySelectorAll('input:checked'), input => cards[Number(input.value)]);
  const pages = document.createDocumentFragment();
  for (let offset = 0; offset < chosen.length; offset += perSheet) {
    for (const reverse of [false, true]) {
      const sheet = document.createElement('section');
      sheet.className = 'sheet';
      sheet.setAttribute('aria-label', reverse ? 'Answer side' : 'QR side');
      for (let index = 0; index < perSheet; index++) {
        const row = Math.floor(index / columns) * columns;
        const column = index % columns;
        const slot = reverse ? row + columns - 1 - column : index;
        sheet.append(createCard(chosen[offset + slot], reverse));
      }
      pages.append(sheet);
    }
  }

  printButton.disabled = chosen.length === 0;
  document.getElementById('print-empty').hidden = chosen.length !== 0;
  sheets.replaceChildren(pages);
}

function showCards() {
  cards = getCards().filter(card => cardPayload(card, mode.value));
  selection.replaceChildren(...cards.map((card, index) => {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = String(index);
    checkbox.checked = true;
    label.append(checkbox, ' ' + card.title + ' — ' + card.artist);
    return label;
  }));
  renderSheets();
}

function setSelection(checked) {
  for (const checkbox of selection.querySelectorAll('input')) checkbox.checked = checked;
  renderSheets();
}

setupDeckPicker(document.getElementById('active-deck'), showCards);
mode.addEventListener('change', showCards);
selection.addEventListener('change', renderSheets);
document.getElementById('select-all').addEventListener('click', () => setSelection(true));
document.getElementById('select-none').addEventListener('click', () => setSelection(false));
showCards();
printButton.addEventListener('click', () => window.print());
