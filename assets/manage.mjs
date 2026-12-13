import { cardFields, getCards, normalizeCard, saveCards } from './cards.mjs';

const element = id => document.getElementById(id);
const form = element('card-form');
const select = element('cards');
const status = element('editor-status');
let cards = getCards();
let selected = cards.length ? 0 : -1;

function render() {
  const options = cards.map((card, index) => new Option(`${card.title} — ${card.artist}`, index));
  options.unshift(new Option('New card', -1));
  select.replaceChildren(...options);
  select.value = String(selected);
  element('editor-title').textContent = selected === -1 ? 'New card' : 'Edit card';
  element('delete-card').disabled = selected === -1;
  for (const field of cardFields) form.elements.namedItem(field).value = cards[selected]?.[field] ?? '';
}

function update(next, index, message) {
  saveCards(next);
  cards = next;
  selected = index;
  render();
  status.textContent = message;
}

select.addEventListener('change', () => {
  selected = Number(select.value);
  render();
  status.textContent = '';
});

element('new-card').addEventListener('click', () => {
  selected = -1;
  render();
  form.elements.namedItem('title').focus();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const card = normalizeCard(Object.fromEntries(new FormData(form)));
    const next = [...cards];
    const index = selected === -1 ? next.length : selected;
    next[index] = card;
    update(next, index, 'Card saved.');
  } catch (error) {
    status.textContent = error.message;
  }
});

element('delete-card').addEventListener('click', () => {
  if (selected < 0 || !confirm('Delete this card from your local deck?')) return;
  try {
    const next = cards.filter((_, index) => index !== selected);
    update(next, Math.min(selected, next.length - 1), 'Card deleted.');
  } catch (error) {
    status.textContent = error.message;
  }
});

element('import-csv').addEventListener('click', async () => {
  const picker = element('csv-file');
  try {
    const file = picker.files[0];
    if (!file) throw new Error('Choose a CSV file first.');
    if (file.size > 2_000_000) throw new Error('Choose a CSV smaller than 2 MB.');
    const { data, errors, meta } = Papa.parse(await file.text(), { header: true, skipEmptyLines: 'greedy' });
    if (errors.length || meta.renamedHeaders || !['title', 'artist', 'year'].every(field => meta.fields.includes(field))) {
      throw new Error('Check the CSV format. Use the exported header as a template.');
    }
    if (!data.length) throw new Error('The CSV has no cards.');
    const imported = data.map((row, index) => {
      try { return normalizeCard(row); }
      catch (error) { throw new Error(`Card ${index + 1} in the CSV. ${error.message}`); }
    });
    update([...cards, ...imported], cards.length, `Imported ${imported.length} cards.`);
    picker.value = '';
  } catch (error) {
    status.textContent = error.message;
  }
});

element('export-csv').addEventListener('click', () => {
  const csv = Papa.unparse({ fields: cardFields, data: cards }, { escapeFormulae: true });
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'myster-deck.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'CSV exported.';
});

render();
