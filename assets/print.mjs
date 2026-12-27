import { bingoCreditLabel, bingoCredits } from './bingo.mjs';
import { cardPayload, getLibrary } from './cards.mjs';
import { loadBaseDecks, onlyPersonalDecks, setupGameDeckPicker } from './deck-picker.mjs';
import { playableMix } from './deck-mix.mjs';
import { setupDeckGrid } from './deck-grid.mjs';
let worker;
let version = 0;

const mode = document.getElementById('print-mode');
const element = id => document.getElementById(id);
const selection = element('print-selection');
const dialog = element('print-picker');
const style = element('print-color');
const seed = Math.floor(Math.random() * 360);
let chosenCards = new Set();
let draft = new Set();
let cards = [];
const sheets = document.getElementById('sheets');
const guides = document.getElementById('print-guides');
const printButton = document.getElementById('print');
const columns = 3;
const perSheet = columns * 4;

for (const axis of ['x', 'y']) {
  const input = element('print-offset-' + axis);
  const updateOffset = () => {
    const offset = Math.max(Number(input.min), Math.min(Number(input.max), input.valueAsNumber || 0));
    sheets.style.setProperty('--print-offset-' + axis, offset + 'mm');
    return offset;
  };
  input.addEventListener('input', updateOffset);
  input.addEventListener('change', () => { input.value = updateOffset(); });
}

function createCard(card, reverse, jobs, index) {
  const tile = document.createElement('div');
  tile.className = 'print-card';
  if (!card) return tile;
  const treatment = style.value;
  tile.classList.add('print-' + treatment);
  if (treatment !== 'mono') {
    const hue = (seed + index * 137.50776) % 360;
    tile.style.setProperty('--print-hue', hue.toFixed(1));
    tile.dataset.pattern = String(index % 3);
  }
  if (reverse) {
    const answer = document.createElement('div');
    const year = document.createElement('strong');
    year.textContent = card.year;
    answer.append(year, card.title, document.createElement('br'), card.artist);
    const credits = document.createElement('p');
    credits.className = 'print-credits';
    credits.textContent = bingoCreditLabel(card);
    answer.append(credits);
    tile.append(answer);
  } else {
    jobs.push({ tile, payload: cardPayload(card, mode.value) });
  }
  return tile;
}

async function fillCodes(jobs, revision) {
  const done = () => {
    if (revision !== version) return;
    printButton.disabled = !jobs.length;
    printButton.textContent = 'Print';
    worker?.terminate();
    worker = null;
  };
  if (!jobs.length) return done();
  let next = 0;
  const fallback = async () => {
    if (revision !== version) return;
    worker?.terminate();
    worker = null;
    const { makeCode } = await import('./print-worker.mjs');
    while (revision === version && next < jobs.length) {
      const job = jobs[next++];
      job.tile.innerHTML = makeCode(job.payload);
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    done();
  };
  try {
    worker = new Worker(new URL('./print-worker.mjs', import.meta.url), { type: 'module' });
    worker.onerror = fallback;
    worker.onmessage = ({ data }) => {
      if (revision !== version) return;
      jobs[next++].tile.innerHTML = data;
      if (next === jobs.length) done();
    };
    for (const job of jobs) worker.postMessage(job.payload);
  } catch { await fallback(); }
}

function renderSheets() {
  worker?.terminate();
  const jobs = [];
  version++;
  const chosen = cards.map((card, index) => ({ card, index })).filter(({ index }) => chosenCards.has(index));
  const pages = document.createDocumentFragment();
  for (let offset = 0; offset < chosen.length; offset += perSheet) {
    for (const reverse of [false, true]) {
      const sheet = document.createElement('section');
      sheet.className = 'sheet';
      sheet.classList.toggle('answer-sheet', reverse);
      sheet.setAttribute('aria-label', reverse ? 'Answer side' : 'QR side');
      for (let index = 0; index < perSheet; index++) {
        const row = Math.floor(index / columns) * columns;
        const column = index % columns;
        const slot = reverse ? row + columns - 1 - column : index;
        const item = chosen[offset + slot];
        sheet.append(createCard(item?.card, reverse, jobs, item?.index));
      }
      const guide = document.createElement('span');
      guide.className = 'print-calibration';
      guide.textContent = '50 mm';
      sheet.append(guide);
      sheet.append(guides.content.cloneNode(true));
      pages.append(sheet);
    }
  }

  printButton.disabled = true;
  printButton.textContent = 'Preparing…';
  document.getElementById('print-empty').hidden = chosen.length !== 0;
  sheets.replaceChildren(pages);
  fillCodes(jobs, version);
}

function showCards() {
  cards = playableMix(readDecks(), mode.value);
  if (element('bingo-ready').checked) cards = cards.filter(card => bingoCredits(card).type);
  chosenCards = new Set(cards.keys());
  element('choose-print-cards').textContent = 'Select cards · ' + chosenCards.size;
  renderSheets();
}

function showSelection() {
  const keyword = element('print-search').value.trim().toLocaleLowerCase();
  const source = element('print-filter').value;
  const entries = cards.map((card, index) => ({ card, index })).filter(({ card }) => {
    const match = [card.title, card.artist, card.year, card.edition, bingoCreditLabel(card)].join(' ').toLocaleLowerCase().includes(keyword);
    const linked = source === 'both' ? cardPayload(card, 'youtube') && cardPayload(card, 'qrsong')
      : !source || cardPayload(card, source);
    return match && linked;
  });
  selection.replaceChildren(...entries.map(({ card, index }) => {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = String(index);
    checkbox.checked = draft.has(index);
    label.append(checkbox, ' ' + card.title + ' — ' + card.artist + ' · ' + card.year);
    return label;
  }));
  if (!entries.length) selection.textContent = 'No cards match these filters.';
  element('print-selection-count').textContent = draft.size + ' selected';
}

function setSelection(checked) {
  for (const checkbox of selection.querySelectorAll('input')) {
    if (checked) draft.add(Number(checkbox.value));
    else draft.delete(Number(checkbox.value));
  }
  showSelection();
}

const catalog = await loadBaseDecks().catch(() => []);
const active = element('active-deck');
const mix = element('mix-decks');
const readDecks = setupGameDeckPicker(active, mix, showCards, catalog);
setupDeckGrid(element('choose-deck-grid'), active, mix, () => ({ basic: catalog, personal: onlyPersonalDecks(getLibrary()) }));
mode.addEventListener('change', showCards);
element('bingo-ready').addEventListener('change', showCards);
style.addEventListener('change', renderSheets);
element('choose-print-cards').onclick = () => {
  draft = new Set(chosenCards);
  element('print-search').value = '';
  element('print-filter').value = '';
  showSelection();
  dialog.showModal();
  element('print-search').focus();
};
element('print-search').oninput = showSelection;
element('print-filter').onchange = showSelection;
selection.onchange = event => {
  const index = Number(event.target.value);
  if (event.target.checked) draft.add(index);
  else draft.delete(index);
  element('print-selection-count').textContent = draft.size + ' selected';
};
element('select-all').onclick = () => setSelection(true);
element('select-none').onclick = () => setSelection(false);
element('cancel-print-cards').onclick = () => dialog.close();
element('apply-print-cards').onclick = () => {
  chosenCards = new Set(draft);
  dialog.close();
  element('choose-print-cards').textContent = 'Select cards · ' + chosenCards.size;
  renderSheets();
};
element('bingo-ready').checked = new URL(location.href).searchParams.get('bingo') === '1';
showCards();
printButton.addEventListener('click', () => window.print());
