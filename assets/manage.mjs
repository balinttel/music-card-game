import { bingoCreditLabel, bingoCredits } from './bingo.mjs';
import { lockKey, hasPin, isLocked, lock, extendSession, setPin, checkPin } from './library-lock.mjs';
import { setupPairing } from './pair-dialog.mjs';
import { activeDeck, cardFields, cardPayload, getDeviceLibrary, getLibrary, normalizeCard, normalizeLibrary, saveLibrary } from './cards.mjs';
import { sharedLibrary, selectionKey, writeSharedLibrary } from './shared-library.mjs';
import { duplicateFlags, duplicateLabel, recordingDuplicates } from './deck-mix.mjs';
import { deckDetails, hasDeckCover } from './deck-details.mjs';
import { loadBaseDecks, onlyPersonalDecks, orderBasicDecks } from './deck-picker.mjs';
import { deckGroup, deckTile, filterDecks } from './deck-grid.mjs';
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
let viewingBasic;
let showingDeck = ['deck', 'qr', 'import'].some(name => params.has(name));
const currentDeck = () => viewingBasic || activeDeck(library);
const overview = element('library-overview');
const viewMode = element('library-view');
try { overview.dataset.view = localStorage.getItem('myster.library.view') === 'list' ? 'list' : 'cards'; }
catch { overview.dataset.view = 'cards'; }

function setLibraryView(list) {
  overview.dataset.view = list ? 'list' : 'cards';
  viewMode.setAttribute('aria-pressed', String(list));
  viewMode.textContent = list ? 'List' : 'Cards';
}
setLibraryView(overview.dataset.view === 'list');
viewMode.onclick = () => {
  setLibraryView(overview.dataset.view !== 'list');
  try { localStorage.setItem('myster.library.view', overview.dataset.view); } catch { /* Optional display preference. */ }
};
element('back-to-library').onclick = () => {
  showingDeck = false;
  renderLibrary();
  element('library-search').focus();
};
element('library-search').oninput = event => filterDecks(element('library-decks'), event.target.value);
const isBasic = id => id.startsWith('base-');

function renderOverview() {
  const box = element('library-decks');
  const opened = new Map([...box.querySelectorAll('details')].map(group => [group.firstElementChild.textContent, group.open]));
  const basic = orderBasicDecks(baseDecks ?? [], library);
  const personal = onlyPersonalDecks(library);
  box.replaceChildren(...[['Basic decks', basic], ['My decks', personal]].map(([label, decks]) => {
    const { group, list } = deckGroup(label, opened.get(label) ?? true);
    for (const [index, deck] of decks.entries()) {
      const row = node('div', 'library-deck');
      const open = deckTile(deck, { index });
      open.onclick = () => switchDeck(deck.id);
      row.append(open);
      const quick = node('div', 'deck-quickstart actions');
      for (const [mode, label, page] of [['youtube', 'Live deck', 'youtube.html'], ['qrsong', 'QR cards', 'deck.html?mode=qrsong']]) {
        if (!deck.cards.some(card => mode === 'youtube' ? card.youtubeId : card.spotifyUrl || cardPayload(card, 'qrsong'))) continue;
        const link = node('a', 'button', label);
        const destination = new URL(page, location.href);
        destination.searchParams.set('deck', deck.id);
        link.href = destination;
        link.setAttribute('aria-label', label + ' · ' + deck.name);
        quick.append(link);
      }
      if (quick.children.length) row.append(quick);
      if (!isLocked()) {
        const tools = node('div', 'deck-order actions');
        const movable = decks.filter(item => item.id !== 'default');
        const at = movable.findIndex(item => item.id === deck.id);
        for (const [direction, delta] of [['up', -1], ['down', 1]]) {
          const move = node('button', '', delta < 0 ? '↑' : '↓');
          move.type = 'button';
          move.disabled = at < 0 || !movable[at + delta];
          move.setAttribute('aria-label', 'Move ' + deck.name + ' ' + direction);
          move.onclick = async () => {
            const ordered = movable.slice();
            [ordered[at], ordered[at + delta]] = [ordered[at + delta], ordered[at]];
            const next = isBasic(deck.id) ? { ...library, basicOrder: ordered.map(item => item.id) }
              : { ...library, decks: [...ordered, ...library.decks.filter(item => !movable.includes(item))] };
            try {
              await commit(next, 'Deck order saved.');
              [...box.querySelectorAll('button')].find(button => button.getAttribute('aria-label') === move.getAttribute('aria-label') && !button.disabled)?.focus();
            } catch (error) { report(error); }
          };
          tools.append(move);
        }
        row.append(tools);
        const edit = node('button', 'deck-manage');
        edit.type = 'button';
        edit.append(icon('edit'));
        edit.setAttribute('aria-label', 'Edit ' + deck.name);
        edit.onclick = () => switchDeck(deck.id);
        tools.append(edit);
        if (deck.id !== 'default') {
          const remove = node('button', 'deck-manage danger');
          remove.type = 'button';
          remove.append(icon('trash'));
          remove.setAttribute('aria-label', (isBasic(deck.id) ? 'Hide ' : 'Delete ') + deck.name);
          remove.onclick = () => removeDeck(deck.id);
          tools.append(remove);
        }
      }
      list.append(row);
    }
    return group;
  }));
  const restore = element('restore-basic-decks');
  restore.replaceChildren();
  for (const deck of (baseDecks ?? []).filter(item => library.hiddenBasics?.includes(item.id))) {
    const button = node('button', '', 'Restore ' + deck.name);
    button.type = 'button';
    button.disabled = isLocked();
    button.onclick = async () => {
      try { await commit({ ...library, hiddenBasics: library.hiddenBasics.filter(id => id !== deck.id) }, 'Basic deck restored.'); }
      catch (error) { report(error); }
    };
    restore.append(button);
  }
  filterDecks(box, element('library-search').value);
}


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
  const credit = bingoCredits(card);
  const summary = credit.type || credit.featured ? card.artist + ' · ' + bingoCreditLabel(card) : card.artist;
  const artistLabel = node('small', '', summary);
  artistLabel.title = bingoCreditLabel(card);
  text.append(node('strong', '', card.title), artistLabel);
  if (flag) {
    const badge = node('small', 'duplicate-note', duplicateLabel[flag.type]);
    badge.title = flag.match.title + ' · ' + flag.match.artist + ' · ' + flag.match.year;
    text.append(badge);
  }
  info.append(artwork, text);
  const sources = node('span', 'sources');
  function indicator(short, full, css = '') {
    const tag = node('span', 'source ' + css, short);
    const caption = node('span', 'source-tooltip', full);
    tag.tabIndex = 0;
    tag.setAttribute('role', 'img');
    tag.setAttribute('aria-label', full);
    caption.setAttribute('aria-hidden', 'true');
    tag.append(caption);
    sources.append(tag);
  }
  if (cardPayload(card, 'qrsong')) indicator('QR', 'QRSong or Spotify QR', 'qr-source');
  if (card.youtubeId) indicator('YT', 'YouTube link', 'yt-source');
  if (!sources.children.length) sources.append(node('span', 'source', 'Unlinked'));
  const actions = node('div', 'track-actions');
  for (const [label, action] of [['Edit', () => edit(index)], ['Delete', () => removeCard(index)]]) {
    const button = node('button', label === 'Delete' ? 'danger' : '');
    button.append(icon(label === 'Delete' ? 'trash' : 'edit'));
    button.type = 'button';
    button.setAttribute('aria-label', label + ' ' + card.title);
    button.disabled = isLocked();
    button.onclick = action;
    actions.append(button);
  }
  if (card.youtubeId) indicator('Intro', {
    'video-intro': 'Video-only intro', clean: 'Intro checked',
  }[card.youtubeIntro] ?? 'Intro unreviewed');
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
    const matchesText = [card.title, card.artist, card.year, card.edition, bingoCreditLabel(card)].join(' ').toLocaleLowerCase().includes(keyword);
    const hasQr = Boolean(cardPayload(card, 'qrsong'));
    const matchesSource = {
      '': true, youtube: Boolean(card.youtubeId), qr: hasQr,
      'missing-youtube': !card.youtubeId, 'missing-qr': !hasQr, 'bingo-unverified': !bingoCredits(card).type, duplicates: Boolean(flag), 'video-intro': card.youtubeIntro === 'video-intro',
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
  overview.hidden = showingDeck;
  element('deck-detail').hidden = !showingDeck;
  viewMode.hidden = showingDeck;
  if (!showingDeck) renderOverview();
  const visibleDecks = [...orderBasicDecks(baseDecks ?? [], library), ...onlyPersonalDecks(library)];
  deckPicker.replaceChildren(...visibleDecks.map(deck => new Option(deck.name, deck.id)));
  deckPicker.value = currentDeck().id;
  document.querySelector('.library-collection').textContent = isBasic(currentDeck().id) ? 'Basic decks' : 'My decks';
  element('deck-title').textContent = currentDeck().name;
  const years = cards.map(card => card.year);
  const range = years.length ? [...new Set([Math.min(...years), Math.max(...years)])].join('–') : '';
  const qr = cards.filter(card => cardPayload(card, 'qrsong')).length;
  const yt = cards.filter(card => card.youtubeId).length;
  element('deck-stats').textContent = range;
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
    const target = new URL(link.href);
    if (isBasic(currentDeck().id)) target.searchParams.set('deck', currentDeck().id);
    else target.searchParams.delete('deck');
    link.href = target;
  }
  const printLink = document.querySelector('#options a[href^="print.html"]');
  printLink.href = isBasic(currentDeck().id) ? 'print.html?deck=' + currentDeck().id : 'print.html';
  const cover = element('library-cover');
  const deckId = currentDeck().id;
  cover.hidden = !hasDeckCover(deckId);
  if (!cover.hidden) cover.src = new URL('./covers/' + deckId + '.webp', import.meta.url);
  const locked = isLocked();
  const unavailable = locked && !hasPin();
  element('pin-button').hidden = unavailable;
  if (unavailable) libraryStatus.textContent = 'Allow site storage in your browser to edit decks.';
  element('pin-button').querySelector('span').textContent = locked ? 'Unlock edits' : hasPin() ? 'Lock edits' : 'Set edit PIN';
  element('remove-pin').hidden = sharedLibrary || !hasPin() || locked;
  for (const id of ['new-deck', 'open-import', 'new-card', 'rename-deck', 'duplicate-deck', 'delete-deck', 'import-backup', 'backup-file']) {
    element(id).disabled = locked;
  }
  element('delete-deck').disabled = locked || deckId === 'default';
  element('delete-deck').textContent = isBasic(deckId) ? 'Hide basic deck' : 'Delete deck';
  element('restore-deck').hidden = !isBasic(deckId) || !library.decks.some(deck => deck.id === deckId);
  element('restore-deck').disabled = locked;
  element('pair').hidden = locked || !cards.some(card => card.spotifyUrl && !card.youtubeId);
  document.querySelector('.library').classList.toggle('locked', locked);
  renderDeckLinks(library);
  if (showingDeck) renderCards();
  element('cards').removeAttribute('aria-busy');
}

let saving = false;
async function commit(next, message) {
  if (JSON.stringify(getLibrary()) !== JSON.stringify(library)) {
    throw new Error('The deck library changed in another tab. Reload this page before saving.');
  }
  if (saving) throw new Error('A save is already in progress.');
  const switched = next.active !== library.active;
  const content = ({ active, ...saved }) => saved;
  saving = true;
  try {
    if (sharedLibrary && JSON.stringify(content(next)) !== JSON.stringify(content(library))) {
      await writeSharedLibrary(next);
      try { localStorage.setItem(selectionKey, next.active); } catch { /* The edit was saved on the server. */ }
    } else saveLibrary(next);
  } finally { saving = false; }
  library = getLibrary();
  if (switched || library.active === viewingBasic?.id) viewingBasic = null;
  cards = currentDeck().cards;
  document.querySelector('dialog[open]')?.close();
  if (switched) {
    element('card-search').value = '';
    element('card-filter').value = '';
    element('card-sort').value = '';
  }
  renderLibrary();
  libraryStatus.textContent = message;
}

async function update(next, message) {
  showingDeck = true;
  const selected = currentDeck();
  const changed = { ...selected, cards: next };
  const decks = viewingBasic ? [...library.decks, changed] : library.decks.map(deck => deck.id === selected.id ? changed : deck);
  await commit({ ...library, active: selected.id, decks }, message);
}

// Plain HTTP on a private LAN lacks randomUUID. Deck IDs only need uniqueness.
function deckId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, "0")).join("");
}

async function addDeck(name, songs = [], message = 'Deck added.') {
  const deck = { name, cards: songs, id: deckId() };
  showingDeck = true;
  await commit({ active: deck.id, decks: [...library.decks, deck] }, message);
}

async function switchDeck(id) {
  const saved = library.decks.some(deck => deck.id === id);
  const basic = baseDecks?.find(deck => deck.id === id);
  if (!saved && !basic) return;
  showingDeck = true;
  try {
    viewingBasic = saved ? null : basic;
    if (saved && library.active !== id) await commit({ ...library, active: id }, '');
    else {
      cards = currentDeck().cards;
      for (const field of ['card-search', 'card-filter', 'card-sort']) element(field).value = '';
      renderLibrary();
    }
  } catch (error) {
    deckPicker.value = currentDeck().id;
    report(error);
  }
}
function deckDialog(rename) {
  element('deck-dialog-title').textContent = rename ? 'Rename deck' : 'New deck';
  element('save-deck').textContent = rename ? 'Rename' : 'Create';
  element('deck-name').value = rename ? currentDeck().name : '';
  element('deck-form').onsubmit = async event => {
    event.preventDefault();
    const name = element('deck-name').value.trim();
    try {
      if (!name) throw new Error('Enter a deck name.');
      if (!rename) return await addDeck(name);
      const chosen = currentDeck();
      const changed = { ...chosen, name };
      const decks = viewingBasic ? [...library.decks, changed] : library.decks.map(deck => deck.id === chosen.id ? changed : deck);
      await commit({ ...library, active: chosen.id, decks }, 'Deck renamed.');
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
element('duplicate-deck').onclick = async () => {
  try { await addDeck(currentDeck().name.slice(0, 75) + ' copy', cards); }
  catch (error) { report(error); }
};
async function removeDeck(id) {
  if (isLocked() || id === 'default') return;
  const basic = isBasic(id);
  if (!confirm(basic ? 'Hide this basic deck?' : 'Delete the selected deck and all its cards?')) return;
  const decks = basic ? library.decks : library.decks.filter(deck => deck.id !== id);
  try {
    showingDeck = false;
    viewingBasic = null;
    const active = library.active === id ? decks.find(deck => !isBasic(deck.id))?.id ?? decks[0].id : library.active;
    await commit({ ...library, active, decks, ...(basic ? { hiddenBasics: [...(library.hiddenBasics ?? []), id] } : {}) },
      basic ? 'Basic deck hidden.' : 'Deck deleted.');
  } catch (error) { report(error); }
}
element('delete-deck').onclick = () => removeDeck(currentDeck().id);
element('restore-deck').onclick = async () => {
  const original = baseDecks?.find(deck => deck.id === currentDeck().id);
  if (!original || isLocked() || !confirm('Restore the original deck and discard local edits?')) return;
  const decks = library.decks.filter(deck => deck.id !== original.id);
  if (!decks.length) return;
  try {
    await commit({ ...library, active: decks[0].id, decks }, 'Original basic deck restored.');
    switchDeck(original.id);
  } catch (error) { report(error); }
};
element('card-search').oninput = renderCards;
element('card-filter').onchange = renderCards;
element('card-sort').onchange = renderCards;

function edit(index, qr = '') {
  selected = index;
  element('transfer-card').hidden = index < 0;
  element('editor-title').textContent = index === -1 ? 'Add song' : 'Edit song';
  for (const field of cardFields) form.elements.namedItem(field).value = cards[index]?.[field] ?? '';
  if (index === -1) form.elements.namedItem('qrPayload').value = qr;
  show('editor');
}

element('new-card').onclick = () => edit(-1);
form.onsubmit = async event => {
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
    await update(next, 'Card saved.');
  } catch (error) { report(error); }
};

const transferDestination = element('transfer-destination');
let transfer;
function transferGroups() {
  return [
    ['Basic decks', orderBasicDecks(baseDecks ?? library.decks.filter(deck => isBasic(deck.id)), library)],
    ['My decks', onlyPersonalDecks(library)],
  ];
}

function updateTransferButtons() {
  const available = Boolean(transferDestination.value) && !isLocked();
  element('copy-track').disabled = element('move-track').disabled = !available;
}

function renderTransferDestinations() {
  const previous = transferDestination.value;
  transferDestination.replaceChildren(new Option('Choose a deck', ''));
  let destinations = 0;
  for (const [name, decks] of transferGroups()) {
    const group = node('optgroup', '');
    group.label = name;
    for (const deck of decks) {
      if (deck.id === transfer.sourceId) continue;
      const duplicate = recordingDuplicates([transfer.card], deck.cards)[0];
      const option = new Option(deck.name + (duplicate ? ' · Already in deck' : ''), deck.id);
      option.disabled = duplicate;
      if (!duplicate) destinations++;
      group.append(option);
    }
    if (group.childElementCount) transferDestination.append(group);
  }
  element('transfer-track-help').textContent = destinations
    ? 'Copy keeps the track in both decks. Move removes it from this deck.'
    : 'No available destination. Create another deck or select a track that is not already in the other decks.';
  if ([...transferDestination.options].some(option => option.value === previous && !option.disabled)) {
    transferDestination.value = previous;
  }
  updateTransferButtons();
}

element('transfer-card').onclick = () => {
  const card = cards[selected];
  if (!card || isLocked()) return;
  if (cardFields.some(field => form.elements.namedItem(field).value !== String(card[field] ?? ''))) {
    return report(new Error('Save your edits before moving or copying this track.'));
  }
  const source = currentDeck();
  transfer = { sourceId: source.id, index: selected, card };
  element('transfer-track-name').textContent = card.title + ' · ' + card.artist + ' · From ' + source.name;
  transferDestination.value = '';
  renderTransferDestinations();
  show('transfer-track');
};

transferDestination.onchange = updateTransferButtons;
element('back-to-track-editor').onclick = () => edit(transfer.index);
element('transfer-track-form').onsubmit = async event => {
  event.preventDefault();
  const operation = event.submitter?.value;
  if (!['move', 'copy'].includes(operation)) return;
  const source = currentDeck();
  if (!transfer || isLocked() || source.id !== transfer.sourceId || source.cards[transfer.index] !== transfer.card) {
    return report(new Error('The source deck changed or edits are locked. Open the track again.'));
  }
  const target = transferGroups().flatMap(([, decks]) => decks).find(deck => deck.id === transferDestination.value);
  if (!target || target.id === source.id) return report(new Error('Choose another deck.'));
  if (recordingDuplicates([transfer.card], target.cards)[0]) {
    return report(new Error('That recording is already in the destination deck.'));
  }
  const moving = operation === 'move';
  const decks = new Map(library.decks.map(deck => [deck.id, deck]));
  decks.set(target.id, { ...target, cards: [...target.cards, transfer.card] });
  if (moving) {
    decks.set(source.id, { ...source, cards: source.cards.filter((_, index) => index !== transfer.index) });
  }
  try {
    await commit({ ...library, active: moving ? source.id : library.active, decks: [...decks.values()] },
      (moving ? 'Moved to ' : 'Copied to ') + target.name + '.');
    element('card-search').focus();
  } catch (error) { report(error); }
};

let deletion;
function removeCard(index) {
  if (isLocked()) return;
  deletion = { deck: library.active, card: cards[index], index };
  element('delete-track-name').textContent = cards[index].title + ' · ' + cards[index].artist;
  show('delete-track');
}

element('confirm-delete-track').onclick = async () => {
  if (!deletion || isLocked() || deletion.deck !== library.active || cards[deletion.index] !== deletion.card) {
    return report(new Error('The deck changed. Close this dialog and select the track again.'));
  }
  try { await update(cards.filter((_, index) => index !== deletion.index), 'Card deleted.'); }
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
      remove.onclick = async () => {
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
element('import-csv').onclick = async () => {
  try {
    const chosen = reviewSelection().map(normalizeCard);
    if (!chosen.length || element('import-csv').disabled) return;
    const message = 'Imported ' + chosen.length + (chosen.length === 1 ? ' song.' : ' songs.');
    if (append()) await update([...cards, ...chosen], message);
    else {
      const name = element('import-name').value.trim();
      if (!name) throw new Error('Enter a name for the imported deck.');
      await addDeck(name, chosen, message);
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
    baseDecks ??= await loadBaseDecks({ originals: true });
    const added = new Set(library.decks.map(deck => deck.id));
    for (const deck of baseDecks) {
      const label = node('label', 'check');
      const control = node('input', '');
      control.type = 'checkbox';
      control.name = 'deck';
      control.value = deck.id;
      control.disabled = added.has(deck.id);
      const suffix = control.disabled ? ' · Already added' : '';
      const cover = hasDeckCover(deck.id) ? node('img', 'catalog-cover')
        : node('span', 'catalog-cover christmas-cover', deckDetails(deck.id)[0]);
      cover.setAttribute('aria-hidden', 'true');
      if (cover.tagName === 'IMG') {
        cover.width = cover.height = 48;
        cover.loading = 'lazy';
        cover.alt = '';
        cover.src = new URL('./covers/' + deck.id + '.webp', import.meta.url);
      }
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
baseForm.onsubmit = async event => {
  event.preventDefault();
  try {
    const ids = new Set(new FormData(baseForm).getAll('deck'));
    const chosen = baseDecks.filter(deck => ids.has(deck.id) && !library.decks.some(d => d.id === deck.id));
    if (!chosen.length) return;
    showingDeck = true;
    await commit({ ...library, active: chosen[0].id, decks: [...library.decks, ...chosen] }, 'Added ' + chosen.length + ' base decks.');
    element('base-deck-dialog').close();
  } catch (error) { report(error); }
};

element('export-device-backup').hidden = !sharedLibrary;
element('export-device-backup').onclick = () => {
  download(JSON.stringify({ version: 1, ...getDeviceLibrary() }, null, 2), 'myster-device-library.json', 'application/json');
};
if (sharedLibrary) {
  element('backup-description').textContent =
    'The shared library is saved on the server. The device backup contains earlier edits saved in this browser.';
  element('import-backup').textContent = 'Restore to shared library';
}

element('export-backup').addEventListener('click', () => {
  download(JSON.stringify({ version: 1, ...getLibrary() }, null, 2), 'myster-library.json', 'application/json');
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
    if (sharedLibrary) {
      if (!confirm('Replace the shared library with this backup? Download the current shared library first if you need to keep it.')) return;
      await commit(restored, 'Shared library restored.');
      picker.value = '';
      return;
    }
    const copies = restored.decks.map(deck => ({ ...deck, id: deckId(), name: deck.name.slice(0, 75) + ' copy' }));
    picker.value = '';
    showingDeck = true;
    await commit({ ...library, active: copies[0].id, decks: [...library.decks, ...copies] },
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
    : sharedLibrary ? 'Enter the server edit PIN to change the shared decks.' : remove ? 'Enter your PIN to allow changes without unlocking.' : 'Edits lock again after five minutes of inactivity or when you leave the library.';
  element('pin').autocomplete = setup ? 'new-password' : 'current-password';
  if (sharedLibrary) {
    element('pin').pattern = '[0-9]{12}';
    element('pin').minLength = 12;
  }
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
const directDeck = params.get('deck');
if (directDeck && !isBasic(directDeck)) switchDeck(directDeck);
loadBaseDecks({ originals: true }).then(decks => {
  baseDecks = decks;
  if (directDeck && isBasic(directDeck)) switchDeck(directDeck);
  else renderLibrary();
  if (element('transfer-track').open) renderTransferDestinations();
}).catch(() => { libraryStatus.textContent = 'Basic decks could not load.'; });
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
