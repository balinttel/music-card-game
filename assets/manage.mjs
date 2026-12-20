import { activeDeck, cardFields, cardPayload, getLibrary, normalizeCard, normalizeLibrary, saveLibrary } from './cards.mjs';
import { starterSongs } from './starter.mjs';

const element = id => document.getElementById(id);
const form = element('card-form');
const select = element('cards');
const status = element('editor-status');
const deckPicker = element('active-deck');
const deckName = element('deck-name');
const libraryStatus = element('library-status');
let library = getLibrary();
let cards = activeDeck(library).cards;
let selected = cards.length ? 0 : -1;

function renderCards() {
  const keyword = element('card-search').value.trim().toLocaleLowerCase();
  const filter = element('card-filter').value;
  const sort = element('card-sort').value;
  const entries = cards.map((card, index) => ({ card, index }));
  const shown = entries.filter(({ card, index }) => {
    if (index === selected) return true;
    const matchesText = [card.title, card.artist, card.year, card.edition].join(' ').toLocaleLowerCase().includes(keyword);
    const hasQr = Boolean(cardPayload(card, 'qrsong'));
    const matchesSource = {
      '': true, youtube: Boolean(card.youtubeId), qr: hasQr,
      'missing-youtube': !card.youtubeId, 'missing-qr': !hasQr
    }[filter];
    return matchesText && matchesSource;
  });
  if (sort) shown.sort((a, b) => sort === 'year' ? a.card.year - b.card.year :
    a.card[sort].localeCompare(b.card[sort]));
  select.replaceChildren(new Option('New card', -1), ...shown.map(({ card, index }) =>
    new Option(card.title + ' — ' + card.artist, index)));
  select.value = String(selected);
}

function render() {
  renderCards();
  element('editor-title').textContent = selected === -1 ? 'New card' : 'Edit card';
  element('delete-card').disabled = selected === -1;
  for (const field of cardFields) form.elements.namedItem(field).value = cards[selected]?.[field] ?? '';
}

function commit(next) {
  if (JSON.stringify(getLibrary()) !== JSON.stringify(library)) {
    throw new Error('The deck library changed in another tab. Reload this page before saving.');
  }
  saveLibrary(next);
  library = getLibrary();
  cards = activeDeck(library).cards;
}

function renderLibrary() {
  deckPicker.replaceChildren(...library.decks.map(deck => new Option(deck.name, deck.id)));
  deckPicker.value = library.active;
  deckName.value = activeDeck(library).name;
  element('delete-deck').disabled = library.decks.length < 2;
}

function update(next, index, message) {
  const decks = library.decks.map(deck => deck.id === library.active ? { ...deck, cards: next } : deck);
  commit({ ...library, decks });
  selected = index;
  render();
  status.textContent = message;
}

function changeLibrary(next, message) {
  try {
    commit(next);
    selected = cards.length ? 0 : -1;
    renderLibrary();
    render();
    status.textContent = '';
    libraryStatus.textContent = message;
  } catch (error) {
    deckPicker.value = library.active;
    libraryStatus.textContent = error.message;
  }
}

function addDeck(name, cards = []) {
  const deck = { name, cards, id: crypto.randomUUID() };
  changeLibrary({ active: deck.id, decks: [...library.decks, deck] }, 'Deck added.');
}

deckPicker.addEventListener('change', () => changeLibrary({ ...library, active: deckPicker.value }, 'Deck selected.'));
element('create-deck').addEventListener('click', () => addDeck(deckName.value));
element('duplicate-deck').addEventListener('click', () => addDeck(activeDeck(library).name.slice(0, 75) + ' copy', cards));
element('starter-deck').addEventListener('click', () => addDeck('Myster starter songs', starterSongs));
element('rename-deck').addEventListener('click', () => {
  const decks = library.decks.map(deck => deck.id === library.active ? { ...deck, name: deckName.value } : deck);
  changeLibrary({ ...library, decks }, 'Deck renamed.');
});
element('delete-deck').addEventListener('click', () => {
  if (library.decks.length < 2 || !confirm('Delete the selected deck and all its cards?')) return;
  const decks = library.decks.filter(deck => deck.id !== library.active);
  changeLibrary({ active: decks[0].id, decks }, 'Deck deleted.');
});
element('card-search').addEventListener('input', renderCards);
element('card-filter').addEventListener('change', renderCards);
element('card-sort').addEventListener('change', renderCards);

function sameCard(first, second) {
  return ['title', 'artist', 'year'].every(field =>
    String(first[field]).toLocaleLowerCase() === String(second[field]).toLocaleLowerCase()) ||
    ['youtubeId', 'spotifyUrl', 'qrPayload'].some(field => first[field] && first[field] === second[field]);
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
    const duplicate = cards.some((existing, i) => i !== selected && sameCard(existing, card));
    if (duplicate && !confirm('A card with this song or playback link already exists. Save anyway?')) return;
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
    const before = library;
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
    if (before !== library) throw new Error('The deck changed while reading the CSV. Import it again.');
    const compared = [...cards];
    let duplicates = 0;
    for (const card of imported) {
      if (compared.some(existing => sameCard(existing, card))) duplicates++;
      compared.push(card);
    }
    if (duplicates && !confirm(duplicates + ' imported cards match songs or playback links already in this deck. Import anyway?')) return;
    update(compared, cards.length, `Imported ${imported.length} cards.`);
    picker.value = '';
  } catch (error) {
    status.textContent = error.message;
  }
});

function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

element('export-csv').addEventListener('click', () => {
  const csv = Papa.unparse({ fields: cardFields, data: cards }, { escapeFormulae: true });
  download(csv, 'myster-deck.csv', 'text/csv;charset=utf-8');
  status.textContent = 'CSV exported.';
});

element('export-backup').addEventListener('click', () => {
  download(JSON.stringify({ version: 1, ...library }, null, 2), 'myster-library.json', 'application/json');
  libraryStatus.textContent = 'Library backup downloaded.';
});

element('import-backup').addEventListener('click', async () => {
  const picker = element('backup-file');
  try {
    const file = picker.files[0];
    if (!file || file.size > 5_000_000) throw new Error('Choose a JSON backup smaller than 5 MB.');
    const backup = JSON.parse(await file.text());
    if (backup?.version !== 1) throw new Error('Choose a Myster library backup.');
    const restored = normalizeLibrary(backup);
    const copies = restored.decks.map(deck => ({ ...deck, id: crypto.randomUUID(), name: deck.name.slice(0, 75) + ' copy' }));
    picker.value = '';
    changeLibrary({ active: copies[0].id, decks: [...library.decks, ...copies] },
      'Restored ' + copies.length + ' decks as copies.');
  } catch (error) {
    libraryStatus.textContent = error.message;
  }
});

const params = new URLSearchParams(location.search);
const qr = params.get('qr');
if (qr) {
  const matches = cards.map((card, index) => ({ card, index }))
    .filter(({ card }) => card.qrPayload === qr || card.spotifyUrl === qr);
  selected = matches.length === 1 ? matches[0].index : -1;
}
renderLibrary();
render();
if (qr && selected === -1) form.elements.namedItem('qrPayload').value = qr;
