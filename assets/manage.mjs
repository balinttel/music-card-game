import { lockKey, hasPin, isLocked, lock, extendSession, setPin, checkPin } from './library-lock.mjs';
import { setupPairing } from './pair-dialog.mjs';
import { activeDeck, cardFields, cardPayload, getLibrary, normalizeCard, normalizeLibrary, saveLibrary } from './cards.mjs';
import { duplicateFlags, duplicateLabel } from './deck-mix.mjs';
import { deckDetails, hasDeckCover } from './deck-details.mjs';
import { loadBaseDecks } from './deck-picker.mjs';
import { loadSpotifyPlaylist } from './qrsong-playlist.mjs';
import { starterSongs } from './starter.mjs';
import { renderDeckLinks, icon } from './navigation.mjs';
import { cleanSources, duplicates, parsePlaylists, reviewTracks } from './playlist.mjs';

const element = id => document.getElementById(id);
const form = element('card-form');
const deckPicker = element('active-deck');
const libraryStatus = element('library-status');
const params = new URLSearchParams(location.search);
let library = getLibrary();
let cards = activeDeck(library).cards;
let selected = -1;
let baseDecks;

function node(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function report(error) {
  const dialog = document.querySelector('dialog[open]');
  if (!dialog) {
    libraryStatus.textContent = error.message;
    return;
  }
  const message = dialog.querySelector('.error');
  message.textContent = error.message;
  message.scrollIntoView({ block: 'nearest' });
}

function show(id) {
  document.querySelector('dialog[open]')?.close();
  const dialog = element(id);
  dialog.querySelector('.error').textContent = '';
  dialog.showModal();
}
for (const dialog of document.querySelectorAll('dialog:not(.drawer)')) {
  const error = node('p', 'error');
  error.setAttribute('role', 'alert');
  dialog.append(error);
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
}

function songRow(card, index, flag) {
  const row = node('div', 'track-grid song-row');
  const info = node('span', 'song-info');
  const artwork = node('span', 'mini art-' + (index % 5));
  const text = node('span', 'song-text');
  text.append(node('strong', '', card.title), node('small', '', card.artist));
  if (flag) {
    const badge = node('small', 'duplicate-note', duplicateLabel[flag.type]);
    badge.title = flag.match.title + ' · ' + flag.match.artist + ' · ' + flag.match.year;
    text.append(badge);
  }
  info.append(artwork, text);
  const sources = node('span', 'sources');
  if (cardPayload(card, 'qrsong')) sources.append(node('span', 'source qr-source', 'QRSong'));
  if (card.youtubeId) sources.append(node('span', 'source yt-source', 'YouTube'));
  if (!sources.children.length) sources.append(node('span', 'source', 'Unlinked'));
  const actions = node('div', 'track-actions');
  for (const [label, action] of [['Edit', () => edit(index)], ['Delete', () => removeCard(index)]]) {
    const button = node('button', label === 'Delete' ? 'danger' : '', label);
    button.type = 'button';
    button.setAttribute('aria-label', label + ' ' + card.title);
    button.disabled = isLocked();
    button.onclick = action;
    actions.append(button);
  }
  if (card.youtubeIntro === 'video-intro') sources.append(node('span', 'source duplicate-note', 'Video-only intro'));
  if (card.youtubeId && !card.youtubeIntro) sources.append(node('span', 'source', 'Intro unreviewed'));
  row.append(node('span', 'number', index + 1), info, node('span', 'year', card.year), sources, actions);
  return row;
}

function renderCards() {
  const keyword = element('card-search').value.trim().toLocaleLowerCase();
  const filter = element('card-filter').value;
  const sort = element('card-sort').value;
  const flags = duplicateFlags(cards);
  const entries = cards.map((card, index) => ({ card, index, flag: flags[index] }));
  const shown = entries.filter(({ card, flag }) => {
    const matchesText = [card.title, card.artist, card.year, card.edition].join(' ').toLocaleLowerCase().includes(keyword);
    const hasQr = Boolean(cardPayload(card, 'qrsong'));
    const matchesSource = {
      '': true, youtube: Boolean(card.youtubeId), qr: hasQr,
      'missing-youtube': !card.youtubeId, 'missing-qr': !hasQr, duplicates: Boolean(flag), 'video-intro': card.youtubeIntro === 'video-intro',
    }[filter];
    return matchesText && matchesSource;
  });
  if (sort) shown.sort((a, b) => sort === 'year' ? a.card.year - b.card.year :
    a.card[sort].localeCompare(b.card[sort]));
  element('cards').replaceChildren(...shown.map(({ card, index, flag }) => songRow(card, index, flag)));
  element('track-count').textContent = shown.length;
  element('no-songs').hidden = shown.length > 0;
  element('no-songs').textContent = cards.length ? 'No matching songs. Try another search or source.' : 'Import a playlist or add your first song.';
}

function renderLibrary() {
  deckPicker.replaceChildren(...library.decks.map(deck => new Option(deck.name, deck.id)));
  deckPicker.value = library.active;
  element('deck-title').textContent = activeDeck(library).name;
  const years = cards.map(card => card.year);
  const range = years.length ? [...new Set([Math.min(...years), Math.max(...years)])].join('–') : '';
  const qr = cards.filter(card => cardPayload(card, 'qrsong')).length;
  const yt = cards.filter(card => card.youtubeId).length;
  element('deck-stats').textContent = [range, qr + ' QRSong', yt + ' YouTube'].filter(Boolean).join('  ·  ');
  const qrPlay = element('play-deck');
  const youtubePlay = element('play-youtube');
  qrPlay.hidden = !qr;
  youtubePlay.hidden = !yt;
  for (const [link, label, count] of [[qrPlay, 'QRSong', qr], [youtubePlay, 'YouTube', yt]]) {
    let caption = link.querySelector('span');
    if (!caption) {
      for (const child of [...link.childNodes]) if (child.nodeType === Node.TEXT_NODE) child.remove();
      caption = node('span', '');
      link.append(caption);
    }
    caption.textContent = label + ' · ' + count;
    link.title = (cards.length - count) + ' songs without a compatible link';
  }
  const cover = element('library-cover');
  const deckId = activeDeck(library).id;
  cover.hidden = !hasDeckCover(deckId);
  if (!cover.hidden) cover.src = new URL('./covers/' + deckId + '.webp', import.meta.url);
  const locked = isLocked();
  const unavailable = locked && !hasPin();
  element('pin-button').hidden = unavailable;
  if (unavailable) libraryStatus.textContent = 'Allow site storage in your browser to edit decks.';
  element('pin-button').querySelector('span').textContent = locked ? 'Unlock edits' : hasPin() ? 'Lock edits' : 'Set edit PIN';
  element('remove-pin').hidden = !hasPin() || locked;
  for (const id of ['new-deck', 'open-import', 'new-card', 'rename-deck', 'duplicate-deck', 'delete-deck', 'import-backup', 'backup-file']) {
    element(id).disabled = locked;
  }
  element('delete-deck').disabled = locked || library.decks.length < 2;
  element('pair').hidden = locked || !cards.some(card => card.spotifyUrl && !card.youtubeId);
  document.querySelector('.library').classList.toggle('locked', locked);
  renderDeckLinks(library);
  renderCards();
  element('cards').removeAttribute('aria-busy');
}

function commit(next, message) {
  if (JSON.stringify(getLibrary()) !== JSON.stringify(library)) {
    throw new Error('The deck library changed in another tab. Reload this page before saving.');
  }
  saveLibrary(next);
  const switched = next.active !== library.active;
  library = getLibrary();
  cards = activeDeck(library).cards;
  document.querySelector('dialog[open]')?.close();
  if (switched) {
    element('card-search').value = '';
    element('card-filter').value = '';
    element('card-sort').value = '';
  }
  renderLibrary();
  libraryStatus.textContent = message;
}

function update(next, message) {
  const decks = library.decks.map(deck => deck.id === library.active ? { ...deck, cards: next } : deck);
  commit({ ...library, decks }, message);
}

// Plain HTTP on a private LAN lacks randomUUID. Deck IDs only need uniqueness.
function deckId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, "0")).join("");
}

function addDeck(name, songs = [], message = 'Deck added.') {
  const deck = { name, cards: songs, id: deckId() };
  commit({ active: deck.id, decks: [...library.decks, deck] }, message);
}

function switchDeck(id) {
  if (!library.decks.some(deck => deck.id === id)) return;
  try { commit({ ...library, active: id }, ''); }
  catch (error) {
    deckPicker.value = library.active;
    report(error);
  }
}

function deckDialog(rename) {
  element('deck-dialog-title').textContent = rename ? 'Rename deck' : 'New deck';
  element('save-deck').textContent = rename ? 'Rename' : 'Create';
  element('deck-name').value = rename ? activeDeck(library).name : '';
  element('deck-form').onsubmit = event => {
    event.preventDefault();
    const name = element('deck-name').value.trim();
    try {
      if (!name) throw new Error('Enter a deck name.');
      if (!rename) return addDeck(name);
      const decks = library.decks.map(deck => deck.id === library.active ? { ...deck, name } : deck);
      commit({ ...library, decks }, 'Deck renamed.');
    } catch (error) { report(error); }
  };
  show('deck-dialog');
}

deckPicker.onchange = () => switchDeck(deckPicker.value);
element('library-add-button').onclick = () => show('library-add');
element('library-settings-button').onclick = () => show('library-settings');
element('new-deck').onclick = () => deckDialog(false);
element('deck-tools').onclick = () => show('options');
element('rename-deck').onclick = () => deckDialog(true);
element('duplicate-deck').onclick = () => {
  try { addDeck(activeDeck(library).name.slice(0, 75) + ' copy', cards); }
  catch (error) { report(error); }
};
element('delete-deck').onclick = () => {
  if (library.decks.length < 2 || !confirm('Delete the selected deck and all its cards?')) return;
  const decks = library.decks.filter(deck => deck.id !== library.active);
  try { commit({ active: decks[0].id, decks }, 'Deck deleted.'); }
  catch (error) { report(error); }
};
element('card-search').oninput = renderCards;
element('card-filter').onchange = renderCards;
element('card-sort').onchange = renderCards;

function edit(index, qr = '') {
  selected = index;
  element('editor-title').textContent = index === -1 ? 'Add song' : 'Edit song';
  for (const field of cardFields) form.elements.namedItem(field).value = cards[index]?.[field] ?? '';
  if (index === -1) form.elements.namedItem('qrPayload').value = qr;
  show('editor');
}

element('new-card').onclick = () => edit(-1);
form.onsubmit = event => {
  event.preventDefault();
  try {
    const card = normalizeCard(cleanSources(Object.fromEntries(new FormData(form))));
    if (selected >= 0 && cards[selected].youtubeId !== card.youtubeId && cards[selected].youtubeIntro === card.youtubeIntro) delete card.youtubeIntro;
    const next = [...cards];
    const index = selected === -1 ? next.length : selected;
    const duplicate = duplicateFlags([card], cards.filter((_, i) => i !== index))[0];
    if (duplicate && !confirm(duplicateLabel[duplicate.type] + ' of ' + duplicate.match.title +
      ' by ' + duplicate.match.artist + '. Save both cards?')) return;
    next[index] = card;
    update(next, 'Card saved.');
  } catch (error) { report(error); }
};

let deletion;
function removeCard(index) {
  if (isLocked()) return;
  deletion = { deck: library.active, card: cards[index], index };
  element('delete-track-name').textContent = cards[index].title + ' · ' + cards[index].artist;
  show('delete-track');
}

element('confirm-delete-track').onclick = () => {
  if (!deletion || isLocked() || deletion.deck !== library.active || cards[deletion.index] !== deletion.card) {
    return report(new Error('The deck changed. Close this dialog and select the track again.'));
  }
  try { update(cards.filter((_, index) => index !== deletion.index), 'Card deleted.'); }
  catch (error) { report(error); }
};

let playlists = [];
let review = [];
let readId = 0;
let pendingLink;
function cancelRead() {
  readId++;
  pendingLink?.abort();
  pendingLink = undefined;
  element('load-link').disabled = false;
  element('link-status').textContent = '';
}

const append = () => element('destination').value === 'append';
function pickSource() {
  cancelRead();
  element('review').hidden = true;
  element('pick-source').hidden = false;
  element('csv-file').value = '';
  element('paste').value = '';
  element('playlist').querySelector('.error').textContent = '';
}
element('open-import').onclick = () => {
  element('playlist-link').value = '';
  pickSource();
  show('playlist');
};
element('pick-again').onclick = pickSource;
element('playlist').onclose = cancelRead;
element('playlist-link').oninput = cancelRead;
element('link-form').onsubmit = async event => {
  event.preventDefault();
  cancelRead();
  const request = readId;
  const controller = new AbortController();
  pendingLink = controller;
  const timer = setTimeout(() => controller.abort(new Error('QRSong timed out. Try again or import a file.')), 45000);
  element('load-link').disabled = true;
  element('link-status').textContent = 'Loading tracks from QRSong…';
  element('playlist').querySelector('.error').textContent = '';
  try {
    const list = await loadSpotifyPlaylist(element('playlist-link').value, controller.signal);
    if (request === readId && element('playlist').open) reviewSource([list]);
  } catch (error) {
    if (request === readId && element('playlist').open) report(error);
  } finally {
    clearTimeout(timer);
    if (request === readId) cancelRead();
  }
};

function reviewSelection() {
  const valid = review.filter(item => !item.error);
  const repeats = duplicates(valid.map(item => item.card), append() ? cards : []);
  const flags = duplicateFlags(valid.map(item => item.card), append() ? cards : [], { earlierOnly: true });
  const skip = element('skip-duplicates').checked;
  const chosen = [];
  for (const [i, item] of valid.entries()) {
    const skipped = skip && repeats[i];
    item.line.classList.toggle('skipped', skipped);
    const note = repeats[i] ? (skip ? 'Duplicate skipped' : 'Duplicate') :
      flags[i] ? duplicateLabel[flags[i].type] : item.matched ? 'Year from library' : '';
    if (item.note.textContent !== note) item.note.textContent = note;
    if (!skipped) chosen.push(item.card);
  }
  const missing = chosen.filter(card => !card.year).length;
  const unsupported = review.length - valid.length;
  const ready = chosen.length - missing;
  const incomplete = missing + unsupported > 0;
  element('ready-label').hidden = !incomplete;
  element('jump-to-issue').hidden = !incomplete;
  const onlyReady = element('ready-only').checked;
  const summary = [ready + ' ready'];
  if (missing) summary.push(missing + (missing === 1 ? ' needs a year' : ' need a year'));
  if (unsupported) summary.push(unsupported + ' invalid');
  const count = repeats.filter(Boolean).length;
  if (count) summary.push(count + (count === 1 ? ' duplicate' : ' duplicates'));
  const potential = flags.filter((flag, i) => flag && !repeats[i]).length;
  if (potential) summary.push(potential + (potential === 1 ? ' possible cover/version' : ' possible covers/versions'));
  element('review-stats').textContent = summary.join(' · ');
  element('import-csv').disabled = !ready || (incomplete && !onlyReady);
  element('import-csv').textContent = ready === 1 ? 'Import 1 song' : 'Import ' + ready + ' songs';
  element('import-name-label').hidden = append();
  return onlyReady ? chosen.filter(card => card.year) : chosen;
}

element('jump-to-issue').onclick = () => {
  const issue = review.find(item => item.error || (!item.card.year && !item.line.classList.contains('skipped')));
  const control = issue?.line.querySelector('input,button');
  control?.focus();
  control?.scrollIntoView({ block: 'center' });
};

function showPlaylist() {
  element('ready-only').checked = false;
  const list = playlists[Number(element('list-picker').value)];
  element('import-name').value = list.name.slice(0, 80);
  element('provider-summary').hidden = !list.summary;
  element('provider-summary').textContent = list.summary || '';
  const known = [...starterSongs, ...library.decks.flatMap(deck => deck.cards)];
  review = reviewTracks(list.rows, known);
  const lines = review.map((item, i) => {
    const { card, error } = item;
    const line = node('div', 'review-row');
    const copy = node('div', '');
    copy.append(node('strong', '', card.title || 'Unknown track'), node('small', '', card.artist || ''));
    item.line = line;
    item.note = node('small', 'reason', error ? 'Row ' + (i + 1) + ' · ' + error : '');
    copy.append(item.note);
    line.append(copy);
    if (error) {
      const remove = node('button', '', 'Exclude');
      remove.onclick = () => {
        review = review.filter(other => other !== item);
        line.remove();
        reviewSelection();
      };
      line.append(remove);
    } else {
      const year = node('input', '');
      year.type = 'number';
      year.min = 1000;
      year.max = 9999;
      year.placeholder = 'Year';
      year.setAttribute('aria-label', 'Year for ' + card.title);
      year.value = card.year;
      year.oninput = () => {
        card.year = year.validity.valid && year.value ? Number(year.value) : '';
        item.matched = false;
        reviewSelection();
      };
      line.append(year);
    }
    return line;
  });
  element('review-rows').replaceChildren(...lines);
  element('review-rows').scrollTop = 0;
  reviewSelection();
}

function reviewSource(lists) {
  playlists = lists;
  element('list-picker').replaceChildren(...playlists.map((list, i) => new Option(list.name, i)));
  element('playlist-choice').hidden = playlists.length < 2;
  element('destination').value = 'new';
  element('destination').options[1].textContent = 'Add to ' + activeDeck(library).name;
  element('skip-duplicates').checked = !lists[0].keepDuplicates;
  element('playlist').querySelector('.error').textContent = '';
  showPlaylist();
  element('review').hidden = false;
  element('pick-source').hidden = true;
  element('playlist').querySelector('[data-close]').focus({ preventScroll: true });
  element('playlist').scrollTop = 0;
}

element('list-picker').onchange = showPlaylist;
element('destination').onchange = reviewSelection;
element('ready-only').onchange = reviewSelection;
element('skip-duplicates').onchange = reviewSelection;
// The CSV parser is only needed for local import and export.
let csvReady;
function csvParser() {
  csvReady ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.onload = () => resolve(window.Papa);
    script.onerror = () => {
      csvReady = null;
      reject(new Error('The CSV reader could not be loaded. Please try again.'));
    };
    script.src = 'assets/vendor/papaparse.js';
    document.head.append(script);
  });
  return csvReady;
}

element('csv-file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  cancelRead();
  const request = readId;
  try {
    if (file.size > 10_000_000) throw new Error('Choose a playlist file smaller than 10 MB.');
    const [text, Papa] = await Promise.all([file.text(), csvParser()]);
    if (request === readId) reviewSource(parsePlaylists(text, file.name.replace(/\.[^.]+$/, ''), Papa));
  } catch (error) { if (request === readId) report(error); }
  event.target.value = '';
};
element('read-paste').onclick = async () => {
  cancelRead();
  const request = readId;
  try {
    const Papa = await csvParser();
    if (request === readId) reviewSource(parsePlaylists(element('paste').value, 'Imported songs', Papa));
  } catch (error) { if (request === readId) report(error); }
};
element('import-csv').onclick = () => {
  try {
    const chosen = reviewSelection().map(normalizeCard);
    if (!chosen.length || element('import-csv').disabled) return;
    const message = 'Imported ' + chosen.length + (chosen.length === 1 ? ' song.' : ' songs.');
    if (append()) update([...cards, ...chosen], message);
    else {
      const name = element('import-name').value.trim();
      if (!name) throw new Error('Enter a name for the imported deck.');
      addDeck(name, chosen, message);
    }
  } catch (error) { report(error); }
};
function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

element('export-csv').addEventListener('click', async () => {
  let Papa;
  try { Papa = await csvParser(); }
  catch (error) { return report(error); }
  const csv = Papa.unparse({ fields: cardFields, data: cards }, { escapeFormulae: true });
  download(csv, 'myster-deck.csv', 'text/csv;charset=utf-8');
  element('options').close();
  libraryStatus.textContent = 'CSV exported.';
});

const baseForm = element('base-deck-form');
const baseOptions = element('base-deck-options');
const addBase = element('add-base-decks');
const baseStatus = element('base-deck-status');
element('browse-base-decks').onclick = async () => {
  baseOptions.replaceChildren();
  addBase.disabled = true;
  baseStatus.textContent = 'Loading base decks…';
  show('base-deck-dialog');
  try {
    baseDecks ??= await loadBaseDecks();
    const added = new Set(library.decks.map(deck => deck.id));
    for (const deck of baseDecks) {
      const label = node('label', 'check');
      const control = node('input', '');
      control.type = 'checkbox';
      control.name = 'deck';
      control.value = deck.id;
      control.disabled = added.has(deck.id);
      const suffix = control.disabled ? ' · Already added' : '';
      const cover = node('img', 'catalog-cover');
      cover.width = cover.height = 48;
      cover.loading = 'lazy';
      cover.alt = '';
      cover.src = new URL('./covers/' + deck.id + '.webp', import.meta.url);
      const info = node('span', '');
      info.append(node('strong', '', deck.name), node('small', '', deckDetails(deck.id)[1]), node('small', '', deck.cards.length + ' songs' + suffix));
      label.append(cover, info, control);
      baseOptions.append(label);
    }
    baseStatus.textContent = isLocked() ? 'Unlock edits to add decks.' : '';
  } catch (error) {
    baseStatus.textContent = error.message;
  }
};
baseForm.onchange = () => {
  addBase.disabled = isLocked() || !baseOptions.querySelector('input:checked');
};
baseForm.onsubmit = event => {
  event.preventDefault();
  try {
    const ids = new Set(new FormData(baseForm).getAll('deck'));
    const chosen = baseDecks.filter(deck => ids.has(deck.id) && !library.decks.some(d => d.id === deck.id));
    if (!chosen.length) return;
    commit({ active: chosen[0].id, decks: [...library.decks, ...chosen] }, 'Added ' + chosen.length + ' base decks.');
    element('base-deck-dialog').close();
  } catch (error) { report(error); }
};

element('export-backup').addEventListener('click', () => {
  download(JSON.stringify({ version: 1, ...library }, null, 2), 'myster-library.json', 'application/json');
  element('backup-dialog').close();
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
    const copies = restored.decks.map(deck => ({ ...deck, id: deckId(), name: deck.name.slice(0, 75) + ' copy' }));
    picker.value = '';
    commit({ active: copies[0].id, decks: [...library.decks, ...copies] },
      'Restored ' + copies.length + ' decks as copies.');
  } catch (error) {
    report(error);
  }
});

setupPairing({
  getCards: () => cards,
  knownCards: () => [...starterSongs, ...library.decks.flatMap(deck => deck.cards)],
  show, update, report,
});

element('backup').onclick = () => show('backup-dialog');

let pinOperation;
let idleTimer;
function refreshAccess(message) {
  document.querySelector('dialog[open]')?.close();
  renderLibrary();
  libraryStatus.textContent = message;
}

function relock() {
  clearTimeout(idleTimer);
  lock();
  refreshAccess('Edits locked. You can still play and switch decks.');
}

function resetIdleTimer() {
  clearTimeout(idleTimer);
  extendSession();
  idleTimer = setTimeout(relock, 5 * 60_000);
}

function pinDialog(operation) {
  pinOperation = operation;
  const setup = operation === 'setup';
  const remove = operation === 'remove';
  element('pin-form').reset();
  element('pin-title').textContent = setup ? 'Set edit PIN' : remove ? 'Remove edit PIN' : 'Unlock edits';
  element('pin-description').textContent = setup
    ? 'Use 6–12 digits to prevent changes in this browser. Anyone can still play and export. Keep a backup. The PIN cannot be recovered.'
    : remove ? 'Enter your PIN to allow changes without unlocking.' : 'Edits lock again after five minutes of inactivity or when you leave the library.';
  element('pin').autocomplete = setup ? 'new-password' : 'current-password';
  element('pin-repeat').hidden = !setup;
  element('pin-confirm').required = setup;
  element('pin-submit').textContent = setup ? 'Set PIN and lock' : remove ? 'Remove PIN' : 'Unlock';
  show('pin-dialog');
}

element('pin-button').onclick = () => {
  if (!crypto.subtle) return report(new Error('Edit PINs require HTTPS or localhost.'));
  if (!hasPin()) pinDialog('setup');
  else if (isLocked()) pinDialog('unlock');
  else {
    element('library-settings').close();
    relock();
  }
};
element('remove-pin').onclick = () => pinDialog('remove');
element('pin-dialog').onclose = () => element('pin-form').reset();
element('pin-form').onsubmit = async event => {
  event.preventDefault();
  const pin = element('pin').value;
  const operation = pinOperation;
  element('pin-submit').disabled = true;
  try {
    if (operation === 'setup') {
      if (pin !== element('pin-confirm').value) throw new Error('The PINs do not match.');
      await setPin(pin);
      relock();
    } else {
      await checkPin(pin, operation === 'remove');
      if (operation === 'unlock' && (!element('pin-dialog').open || document.hidden)) return relock();
      clearTimeout(idleTimer);
      if (operation === 'unlock') resetIdleTimer();
      refreshAccess(operation === 'remove' ? 'Edit PIN removed.' : 'Edits unlocked.');
      if (operation === 'unlock') openRequestedEditor();
    }
  } catch (error) {
    element('pin-form').reset();
    report(error);
  } finally {
    element('pin-submit').disabled = false;
  }
};
for (const name of ['pointerdown', 'keydown', 'input']) {
  document.addEventListener(name, () => {
    if (idleTimer && !isLocked() && hasPin()) resetIdleTimer();
  });
}
window.addEventListener('storage', event => {
  if (event.key === lockKey || event.key === null) {
    lock();
    clearTimeout(idleTimer);
    refreshAccess('Library protection changed in another tab.');
  }
});
window.addEventListener('pagehide', () => {
  if (hasPin()) relock();
});

renderLibrary();
if (params.has('deck')) switchDeck(params.get('deck'));
if (params.has('deck') || params.has('new')) history.replaceState(null, '', location.pathname);
function openRequestedEditor() {
  if (params.has('new')) deckDialog(false);
  else if (params.get('import') === 'spotify' && !params.has('qr')) element('open-import').click();
  params.delete('new');
  params.delete('import');
  const qr = params.get('qr');
  params.delete('qr');
  if (qr) {
    const matches = cards.map((card, index) => ({ card, index }))
      .filter(({ card }) => card.qrPayload === qr || card.spotifyUrl === qr);
    edit(matches.length === 1 ? matches[0].index : -1, qr);
  }
}
if (!isLocked()) openRequestedEditor();
else if (hasPin() && (params.has('new') || params.has('qr') || params.get('import') === 'spotify')) pinDialog('unlock');

if (params.get('base') === '1') {
  history.replaceState(null, '', location.pathname);
  element('browse-base-decks').click();
}
