import { getCards, cardPayload, setupDeckPicker } from './cards.mjs';
let worker;
let version = 0;

const mode = document.getElementById('print-mode');
const selection = document.getElementById('print-selection');
let cards = [];
const sheets = document.getElementById('sheets');
const printButton = document.getElementById('print');
const columns = 3;
const perSheet = columns * 4;

function createCard(card, reverse, jobs) {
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
        sheet.append(createCard(chosen[offset + slot], reverse, jobs));
      }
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
